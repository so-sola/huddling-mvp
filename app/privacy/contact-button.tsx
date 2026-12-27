"use client";

// 문의 보내기 버튼이에요. 메일 주소를 화면에 보이지 않고,
// 누르는 순간에만 조립해서 메일 앱을 열어요 (페이지 HTML에 주소가 그대로 남지 않게 해요).
const USER = "sola1537";
const HOST = "gmail.com";

export function ContactButton() {
  const open = () => {
    const subject = encodeURIComponent("[moimoi] 문의");
    window.location.href = `mailto:${USER}@${HOST}?subject=${subject}`;
  };

  return (
    <div className="flex justify-center">
      <button type="button" onClick={open} className="ui-chip">
        문의 보내기
      </button>
    </div>
  );
}
