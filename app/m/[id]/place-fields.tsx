import { PLACE_NAME_MAX_LENGTH } from "@/lib/candidate-rules";

// 올리기와 수정이 같이 쓰는 "가게 이름"과 "지도 링크" 입력칸이에요.
export function PlaceFields({ name, link }: { name?: string; link?: string }) {
  return (
    <>
      <label className="ui-label">
        가게 이름 *
        <input
          name="placeName"
          defaultValue={name}
          maxLength={PLACE_NAME_MAX_LENGTH}
          placeholder="강남 국밥집"
          className="ui-input"
        />
      </label>
      <label className="ui-label">
        지도 링크
        <input
          name="mapLink"
          inputMode="url"
          defaultValue={link}
          placeholder="지도 앱에서 복사한 링크를 붙여 넣어 주세요"
          className="ui-input"
        />
      </label>
    </>
  );
}
