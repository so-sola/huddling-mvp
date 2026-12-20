// 후보의 가게 이름과 지도 링크예요. DB의 place_text 한 칸에 "이름\n링크" 두 줄로 저장해요.
import { PLACE_LINK_MAX_LENGTH, PLACE_NAME_MAX_LENGTH } from "./candidate-rules";

const URL_PATTERN = /https?:\/\/[^\s<>"']+/;
const BARE_LINK_PATTERN = /^[a-z0-9-]+(\.[a-z0-9-]+)+\/\S*$/i; // "naver.me/abc"처럼 http 없이 적은 주소

// 저장된 글을 이름과 링크로 나눠요. 예전에 한 칸으로 적은 글도 읽을 수 있어요.
export function splitPlace(text: string) {
  const url = text.match(URL_PATTERN)?.[0] ?? "";
  // 예전에 지도 앱의 공유 글을 통째로 넣었으면 "[네이버 지도]" 머리말을 빼고 첫 줄만 이름으로 써요.
  const lines = (url ? text.replace(url, "") : text).split("\n").map((line) => line.trim());
  const name = lines.find((line) => line && !/^\[[^\]]*(지도|맵)\]$/.test(line)) ?? "";
  return { name, url };
}

// 이름 없이 링크만 저장된 후보는 주소 대신 이 말을 제목으로 보여 줘요.
export const NO_NAME_LABEL = "이름 없는 가게";

// 입력칸 두 개를 확인하고 저장할 글로 합쳐요.
export function readPlace(nameInput: string, linkInput: string) {
  let name = nameInput.trim();
  let link = linkInput.trim();
  // 이름 칸에 링크까지 붙여 넣었으면 링크 칸으로 옮겨요.
  if (!link) {
    const split = splitPlace(name);
    name = split.name;
    link = split.url;
  }
  if (!name) return { error: "가게 이름을 적어 주세요." };
  if (name.length > PLACE_NAME_MAX_LENGTH) {
    return { error: `가게 이름은 ${PLACE_NAME_MAX_LENGTH}자까지 적을 수 있어요.` };
  }
  if (link) {
    // 공유 글을 통째로 붙여 넣어도 주소만 골라내요.
    const url = link.match(URL_PATTERN)?.[0] ?? (BARE_LINK_PATTERN.test(link) ? `https://${link}` : "");
    if (!url) return { error: "지도 링크는 http로 시작하는 주소를 붙여 넣어 주세요." };
    if (url.length > PLACE_LINK_MAX_LENGTH) return { error: "지도 링크가 너무 길어요." };
    link = url;
  }
  return { text: link ? `${name}\n${link}` : name };
}
