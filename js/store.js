// 브라우저 저장소(localStorage)만 쓴다. 기기 밖으로 아무것도 보내지 않는다.
(function (global) {
  'use strict';

  function readJSON(key) {
    try {
      var raw = global.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function writeJSON(key, v) {
    try { global.localStorage.setItem(key, JSON.stringify(v)); } catch (e) { /* 저장 불가 환경은 무시 */ }
  }
  function remove(key) {
    try { global.localStorage.removeItem(key); } catch (e) { /* 무시 */ }
  }

  function validateLogin(id, name) {
    id = String(id || '').trim();
    name = String(name || '').trim();
    if (!id || !name) return { ok: false, id: id, name: name, msg: '학번과 이름을 모두 입력하세요.' };
    return { ok: true, id: id, name: name };
  }

  var EXAM_KEY = 'decem-exam-v1';
  var ExamStore = {
    load: function () { return readJSON(EXAM_KEY); },
    save: function (s) { writeJSON(EXAM_KEY, s); },
    reset: function () { remove(EXAM_KEY); }
  };

  var PRACTICE_KEY = 'decem-practice-v1';
  function practiceDefault() {
    return { id: '', name: '', found3: [], made41: [], pairs42: [],
      notes: { s3a: '', s3b: '', s41: '', s42a: '', s42b: '' } };
  }
  var PracticeStore = {
    load: function () {
      var d = practiceDefault(), s = readJSON(PRACTICE_KEY) || {};
      ['id', 'name', 'found3', 'made41', 'pairs42'].forEach(function (k) { if (s[k] !== undefined) d[k] = s[k]; });
      if (s.notes) for (var k in d.notes) if (typeof s.notes[k] === 'string') d.notes[k] = s.notes[k];
      return d;
    },
    save: function (p) { writeJSON(PRACTICE_KEY, p); }
  };

  global.PracticeStore = PracticeStore;
  global.validateLogin = validateLogin;
  global.ExamStore = ExamStore;
  global.StoreUtil = { readJSON: readJSON, writeJSON: writeJSON, remove: remove };
})(window);
