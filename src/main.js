const CONFIG_SHEET = '設定';
const API_CONFIG_SHEET = 'API設定';
const CALENDAR_CONFIG_SHEET = 'カレンダー設定';

/**
 * スプレッドシートのデータを取得
 * 
 * @param {SpreadsheetApp.Sheet} sheet
 * @return {array} カラム名をキーとしたオブジェクトの配列
 */
function getData(sheet) {
  const values = sheet.getDataRange().getValues();
  const keys = values.splice(0, 1)[0];
  return values.map((row) => {
    return Object.fromEntries(
      row.map((value, index) => [
        keys[index], value
      ])
    );
  });
}

/**
 * スプレッドシートにデータを追加
 * 
 * @param {SpreadsheetApp.Sheet} sheet
 * @param {array} data カラム名をキーとしたオブジェクトの配列
 */
function setData(sheet, data) {
  const values = sheet.getDataRange().getValues();
  const keys = values.splice(0, 1)[0];
  const range = sheet.getRange(
    sheet.getLastRow() + 1, 1,
    data.length, keys.length
  )
  range.setValues(
    data.map((row) => {
      return keys.map(key => row[key]);
    })
  )
}

/**
 * 設定を取得
 * 
 * @param {SpreadsheetApp.Sheet} sheet
 * @return {array} カラム名をキーとしたオブジェクトの配列
 */
function getConfig() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = spreadsheet.getSheetByName(CONFIG_SHEET);
  return getData(sheet).filter(row => row['有効']);
}

/**
 * API設定を取得
 *
 * @param {SpreadsheetApp.Sheet} sheet
 * @return {Object} パラメータ名とその値のオブジェクト
 */
function getApiConfig() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = spreadsheet.getSheetByName(API_CONFIG_SHEET);
  const values = sheet.getDataRange().getValues();
  return Object.fromEntries(
    values
      .filter((_, index) => index > 0)
      .map((item) => [item[0], item[1]]
    )
  );
}

/**
 * カレンダー設定を取得
 *
 * @return {Object} パラメータ名とその値のオブジェクト
 */
function getCalendarConfig() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = spreadsheet.getSheetByName(CALENDAR_CONFIG_SHEET);
  const values = sheet.getDataRange().getValues();
  return Object.fromEntries(
    values
      .filter((_, index) => index > 0)
      .map((item) => [item[0], item[1]]
    )
  );
}

/**
 * カレンダーにイベントを追加
 *
 * @param {object} programs カラム名をキーとしたオブジェクトの配列
 */
function addCalendarEvents(programs) {
  const calendarConfig = getCalendarConfig();
  const calendarId = calendarConfig['calendarId'];
  const calendar = CalendarApp.getCalendarById(calendarId);
  programs.forEach((program) => {
    calendar.createEvent(
      program.name,
      new Date(program.startDate),
      new Date(program.endDate),
      {
        description: `${program.description}\n${program.url}`
      }
    )
    Logger.info(`Event ${program.name} (id=${program.id}) created.`);
  });
}

/**
 * 設定から番組情報を記録するシートを取得
 * 
 * @return {SpreadsheetApp.Sheet}
 */
function getSheetByConfig(config) {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  return spreadsheet.getSheetByName(config['シート名']);
}

/**
 * 指定した日数後の日付文字列 (YYYY-MM-DD) を取得する
 * 
 * @param {number} daysToAdd 今日を起点に追加する日数 (0から7の整数)
 * @returns {string} フォーマットされた日付文字列 (例: "2025-07-08")
 * @throws {Error} daysToAdd が有効な範囲外の場合にスローする
 */
function getFormattedDate(daysToAdd) {
  // バリデーション
  if (typeof daysToAdd !== 'number' || !Number.isInteger(daysToAdd) || daysToAdd < 0 || daysToAdd > 7) {
    throw new Error('daysToAdd は0から7の整数である必要があります');
  }

  const date = new Date();
  // 今日を起点に日数を加算
  date.setDate(date.getDate() + daysToAdd);

  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');

  return `${year}-${month}-${day}`;
}

/**
 * 翌日から5日後までの番組情報一覧をAPIから取得する
 * 
 * @return {array} 番組情報
 */
function getProgramList() {
  const config = getApiConfig();
  const programData = [];

  for (let i = 1; i <= 5; i++) {
    const formattedDate = getFormattedDate(i);
    Logger.log(`Fetching program list of day: ${formattedDate}`);
    const url = `${config['url']}/list/${config['area']}/tv/${formattedDate}.json?key=${config['apikey']}`;
    Logger.log(`URL: ${url}`);
    const response = UrlFetchApp.fetch(url);
    programData.push(JSON.parse(response.getContentText()));
  }

  return programData;
}

/**
 * 未登録の番組情報を抽出する
 * 
 * @return {array} 番組情報
 */
function getNewPrograms() {
  const programList = getProgramList();

  return getConfig().map((config) => {
    // 番組名でフィルタリングする
    const programs = programList.map((programsOfDate) => {
      return Object.entries(programsOfDate['list'])
        .map((programsOfService) => {
          const programs = programsOfService[1];
          const filteredPrograms = programs
            .filter((program) => {
              const title = program['title'];
              const matched = title.indexOf(config['番組名マッチキー']) !== -1;
              if (!matched) {
                return false;
              }
              // 除外キーが空文字の場合は空の配列になるように調整
              const excludeKeys = config['番組名除外キー'].split(',').filter((v) => v != '').map((v) => v.trim());
              if (excludeKeys.length === 0) {
                return true;
              }
              // タイトルに含まれる除外キーが1つでもあればfalseを返す
              return !excludeKeys.some((key) => title.indexOf(key) !== -1);
            })
            .map((program) => ({
              ...program,
              "custom_id": [
                program['service']['id'],
                program['area']['id'],
                program['id']
              ].join('-')
            }));
          return filteredPrograms;
        })
        .filter((item) => item.length > 0)
    }).filter((item) => item.length > 0).map((item) => item.flat()).flat();

    if (programs.length === 0) {
      return [];
    }

    const sheet = getSheetByConfig(config);
    const registeredEventIds = getData(sheet).map((row) => row.id);
    return programs
      // 未登録の番組を抽出する
      .filter((program) => registeredEventIds.indexOf(program['custom_id']) === -1)
      .map((program) => ({
        // カラム名に対応する値をセット
        id: program['custom_id'],
        name: program['title'],
        startDate: program['start_time'],
        endDate: program['end_time'],
        description: program['content'],
        // 番組URLを取得するためには別APIを呼ぶ必要があるが、今のところなくてもよいので空文字に設定
        url: '',
        // データ保存先のシート名を設定（ちょっとつらい実装）
        sheetName: config['シート名']
      }));
  });
}

/**
 * 定期実行するメインスクリプト
 */
function main() {
  // 新しい番組があれば登録する
  getNewPrograms()
    .filter((programs) => programs.length > 0)
    .forEach((programs) => {
      const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
      // programsを通して記録するシートは同じであるためとりあえず0番目を取ってくる（改善の余地あり）
      const sheetName = programs[0].sheetName
      // sheetNameプロパティを削除する
      programs.forEach((program) => delete program.sheetName);
      setData(spreadsheet.getSheetByName(sheetName), programs);
      addCalendarEvents(programs);
    });
}

/**
 * ========== Scripts below are deprecated ==========
 */

/**
 * [DEPRECATED] APIから番組情報を取得し、未登録のものを抽出
 */
function fetchNewEvents(config) {
  const response = UrlFetchApp.fetch(config['url']);
  const events = JSON.parse(response.getContentText());

  const sheet = getSheetByConfig(config);
  const registeredEventIds = getData(sheet).map((row) => row.id);
  return events.result
    // aboutキーが存在し、未登録の番組を抽出
    .filter((event) => 'about' in event && registeredEventIds.indexOf(event.id) === -1)
    .map((event) => ({
      // カラム名に対応する値をセット
      id: event.id,
      name: event.name,
      startDate: event.startDate,
      endDate: event.endDate,
      description: event.description,
      url: event.about.canonical
    }));
}