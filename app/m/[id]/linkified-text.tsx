// 붙여 넣은 글을 그대로 보여 주고, 안의 http(s) 링크만 누를 수 있게 해요.
// 글은 HTML로 해석하지 않아요. React가 글자를 그대로 화면에 써서 <script> 같은 것도 글자로만 보여요.
const URL_PATTERN = /(https?:\/\/[^\s<>"']+)/g;

export function LinkifiedText({ text }: { text: string }) {
  const parts = text.split(URL_PATTERN);

  return (
    <span className="whitespace-pre-wrap break-all">
      {parts.map((part, index) =>
        // split에 괄호 묶음을 쓰면 링크는 홀수 번째에 들어와요.
        index % 2 === 1 ? (
          <a
            key={index}
            href={part}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 underline"
          >
            {part}
          </a>
        ) : (
          part
        ),
      )}
    </span>
  );
}
