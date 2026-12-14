/**
 * 卒業お祝い in しまかみさん家 — 参加フォームを作るプログラム
 *
 * 使い方：上の「実行する関数」で createForm を選んで「実行」を1回押すだけ。
 * できあがると、下の「実行ログ」にフォームとスプシのURLが出ます。
 * ※ 回答のメール通知に使うので、このプロジェクトは消さずに残しておいてね。
 */

function createForm() {
  // ---------- フォーム本体 ----------
  var form = FormApp.create('卒業お祝い in しまかみさん家 参加フォーム');
  form.setTitle('卒業お祝い in しまかみさん家');
  form.setDescription(
    '2027年2月18日（木）17:00〜 アフターパーティー\n' +
    'ざっくりの人数を知りたいので、出欠を教えてね。'
  );
  form.setConfirmationMessage('回答ありがとう！当日会えるのを楽しみにしてるね。');
  form.setProgressBar(false);
  form.setShowLinkToRespondAgain(false);

  // ---------- 1ページ目：出欠席・名前 ----------
  var attend = form.addMultipleChoiceItem()
    .setTitle('出欠席')
    .setRequired(true);

  form.addTextItem()
    .setTitle('名前')
    .setRequired(true);

  // ---------- 2ページ目：当日のこと（出席・まだ分からない の人だけ） ----------
  var pageDay = form.addPageBreakItem()
    .setTitle('当日のこと');

  form.addTimeItem()
    .setTitle('来る時間')
    .setHelpText('アフターパーティーは17:00〜。だいたいでOK');

  form.addMultipleChoiceItem()
    .setTitle('会場（しまかみさん家）の場所は分かる？')
    .setChoiceValues(['分かる', '分からない']);

  // ---------- 3ページ目：メッセージ（全員） ----------
  var pageMsg = form.addPageBreakItem()
    .setTitle('卒業するみんなへ');

  form.addParagraphTextItem()
    .setTitle('卒業するみんなへメッセージ');

  // 出欠の答えによって進むページを分ける（欠席 → 時間・会場を飛ばす）
  attend.setChoices([
    attend.createChoice('出席', pageDay),
    attend.createChoice('欠席', pageMsg),
    attend.createChoice('まだ分からない', pageDay)
  ]);

  // ---------- 回答を記録するスプシ ----------
  var ss = SpreadsheetApp.create('卒業お祝い 参加フォームの回答');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());

  // ---------- 回答が来たらメールで知らせる ----------
  ScriptApp.newTrigger('notifyOnSubmit')
    .forForm(form)
    .onFormSubmit()
    .create();

  Logger.log('【みんなに送る回答用URL】 ' + form.getPublishedUrl());
  Logger.log('【フォームの編集画面】 ' + form.getEditUrl());
  Logger.log('【回答が記録されるスプシ】 ' + ss.getUrl());
}

/** 回答が届くたびに呼ばれて、内容をメールで送る */
function notifyOnSubmit(e) {
  var lines = [];
  var name = '';
  var attend = '';
  e.response.getItemResponses().forEach(function (r) {
    var title = r.getItem().getTitle();
    var answer = r.getResponse();
    if (title === '名前') name = answer;
    if (title === '出欠席') attend = answer;
    lines.push('■ ' + title + '\n' + answer);
  });
  MailApp.sendEmail(
    Session.getEffectiveUser().getEmail(),
    '【卒業お祝い】' + name + 'さんから回答（' + attend + '）',
    lines.join('\n\n')
  );
}
