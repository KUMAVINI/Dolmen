"use strict";
/* The words of the first page, in English and Korean. t("key", { name: value }) fills the {name} places. */
const WORDS = {
  en: {
    connecting: "Connecting to the engine", offline: "The engine is not answering. This page reconnects by itself.", starting: "Starting",
    loading: "Loading {model}", loadingPct: "Loading {model}: {n} %", ready: "Ready", asleep: "{model} is not loaded. Your first question loads it.",
    reading: "Reading your question", thinking: "Thinking", writing: "Writing", speed: "{n} tokens a second",
    gpu: "Graphics card", ram: "RAM", ssd: "SSD", holds: "Holds {n} parts of the model", holdsAll: "Holds all {n} parts of the model", holdsGb: "Holds {n} GB of the model",
    rest: "{n} parts that do not fit in RAM", share: "Gave {n} % of the parts used", used: "{a} of {b} GB in use", readsNow: "Reading {n} GB a second",
    startReady: "Ask {model} anything", startWait: "The model is on its way up", hint: "It runs on this computer. Nothing you type leaves it.", hintAway: "It runs on {host}, the computer that serves this page.", addr: "Address for other programs (OpenAI format)",
    copy: "Copy", copied: "Copied", place: "Write your question", think: "Think before answering", longer: "Think longer", skip: "Answer now", send: "Send", stop: "Stop", fresh: "New conversation",
    thought: "Its thoughts, {n} s", foot: "{n} tokens", took: "{n} s", stopped: "Stopped", cut: "Cut off: the answer reached the length limit", failed: "No answer: {why}",
    lock: "This server asks for a key", lockWhy: "Enter the key the server was started with (--api-key).", lockBad: "That key was turned down. Check it and try again.", open: "Open", key: "API key",
    console: "Details and settings (Basalt's console)", other: "한국어", dark: "Dark", light: "Light", choose: "Model",
  },
  ko: {
    connecting: "엔진에 연결하는 중", offline: "엔진이 응답하지 않습니다. 다시 켜지면 저절로 연결됩니다.", starting: "시작하는 중",
    loading: "{model} 불러오는 중", loadingPct: "{model} 불러오는 중 {n} %", ready: "준비됨", asleep: "{model} 꺼져 있음. 첫 질문을 보내면 불러옵니다.",
    reading: "질문을 읽는 중", thinking: "생각하는 중", writing: "답을 쓰는 중", speed: "1초에 {n}토큰",
    gpu: "그래픽카드", ram: "램", ssd: "SSD", holds: "모델 조각 {n}개 보관", holdsAll: "모델 조각 {n}개 모두 보관", holdsGb: "모델 {n} GB 보관",
    rest: "램에 못 들어간 조각 {n}개", share: "쓰인 조각의 {n} %가 여기서 나옴", used: "{b} GB 중 {a} GB 사용", readsNow: "1초에 {n} GB 읽는 중",
    startReady: "{model}에 물어보세요", startWait: "모델이 올라오는 중입니다", hint: "이 컴퓨터에서 돌아갑니다. 입력한 글은 밖으로 나가지 않습니다.", hintAway: "이 페이지를 보여주는 컴퓨터 {host}에서 돌아갑니다.", addr: "다른 프로그램에 넣을 주소 (OpenAI 방식)",
    copy: "복사", copied: "복사됨", place: "질문을 입력하세요", think: "먼저 생각하고 답하기", longer: "더 오래 생각하기", skip: "바로 답하기", send: "보내기", stop: "멈추기", fresh: "새 대화",
    thought: "생각한 내용, {n}초", foot: "{n}토큰", took: "{n}초", stopped: "멈춤", cut: "길이 제한에 닿아 답이 잘렸습니다", failed: "답을 받지 못했습니다: {why}",
    lock: "이 서버는 키가 필요합니다", lockWhy: "서버를 켤 때 정한 키(--api-key)를 입력하세요.", lockBad: "키가 맞지 않습니다. 확인하고 다시 입력하세요.", open: "열기", key: "API 키",
    console: "자세한 정보와 설정 (Basalt 콘솔)", other: "English", dark: "어둡게", light: "밝게", choose: "모델",
  },
};
const Keep = {                                          // settings of this browser; a private window simply forgets them
  get(k) { try { return localStorage.getItem("kimberlite." + k); } catch (_) { return null; } },
  set(k, v) { try { localStorage.setItem("kimberlite." + k, v); } catch (_) { /* not kept */ } },
};
let LANG = Keep.get("lang") || ((navigator.language || "").toLowerCase().startsWith("ko") ? "ko" : "en");
const t = (key, fill) => WORDS[LANG][key].replace(/\{(\w+)\}/g, (_, name) => String(fill[name]));
