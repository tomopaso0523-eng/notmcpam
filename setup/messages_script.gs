/**
 * 上映会用：フォームの「卒業するみんなへメッセージ」を読み出す窓口
 * 前に貼ったプログラムの一番下に、このまま貼り足してね。
 * （合言葉が合っている時だけ、名前とメッセージを返します）
 */
var MESSAGE_KEY = '＜イベントの合言葉＞';

function doGet(e) {
  var out = [];
  if (e && e.parameter && e.parameter.key === MESSAGE_KEY) {
    var form = findPartyForm_();
    if (form) {
      form.getResponses().forEach(function (res) {
        var name = '', attend = '', message = '';
        res.getItemResponses().forEach(function (r) {
          var t = r.getItem().getTitle();
          if (t === '名前') name = String(r.getResponse() || '');
          if (t === '出欠席') attend = String(r.getResponse() || '');
          if (t === '卒業するみんなへメッセージ') message = String(r.getResponse() || '');
        });
        if (message.trim()) out.push({ name: name, attend: attend, message: message.trim(), at: res.getTimestamp() });
      });
    }
  } else {
    out = { error: 'forbidden' };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

/** 回答通知の仕組みから、このプログラムが作ったフォームを見つける */
function findPartyForm_() {
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'notifyOnSubmit') {
      return FormApp.openById(triggers[i].getTriggerSourceId());
    }
  }
  return null;
}

/** うまく動くか確かめる用：実行するとログにメッセージの数が出る */
function testMessages() {
  var res = doGet({ parameter: { key: MESSAGE_KEY } });
  Logger.log(res.getContent());
}
