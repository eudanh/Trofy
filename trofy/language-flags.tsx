import { Circle, Path, Svg } from "@ps5-react/core";
import type { Language } from "./i18n";

const US_STRIPES = [
  "M6.14 2.69A11 11 0 0 1 17.86 2.69Z",
  "M4.06 4.38L19.94 4.38A11 11 0 0 1 21.27 6.08L2.73 6.08A11 11 0 0 1 4.06 4.38Z",
  "M1.85 7.77L22.15 7.77A11 11 0 0 1 22.7 9.46L1.3 9.46A11 11 0 0 1 1.85 7.77Z",
  "M1.03 11.15L22.97 11.15A11 11 0 0 1 22.97 12.85L1.03 12.85A11 11 0 0 1 1.03 11.15Z",
  "M1.3 14.54L22.7 14.54A11 11 0 0 1 22.15 16.23L1.85 16.23A11 11 0 0 1 1.3 14.54Z",
  "M2.73 17.92L21.27 17.92A11 11 0 0 1 19.94 19.62L4.06 19.62A11 11 0 0 1 2.73 17.92Z",
  "M6.14 21.31A11 11 0 0 0 17.86 21.31Z",
];

const US_STARS: [number, number][] = [
  [6.4, 4.8], [8.8, 4.8], [11.0, 4.8],
  [5.2, 6.9], [7.6, 6.9], [10.0, 6.9],
  [6.4, 9.0], [8.8, 9.0], [11.0, 9.0],
  [5.2, 11.1], [7.6, 11.1], [10.0, 11.1],
];

const KR_TRIGRAMS =
  "M5.93 10.2L8.06 7.05L8.62 7.43L6.49 10.58ZM4.98 9.55L7.1 6.4L7.67 6.78L5.54 9.93ZM4.02 8.91L6.15 5.76L6.71 6.14L4.59 9.29Z" +
  "M18.07 13.8L17.15 15.16L16.59 14.78L17.51 13.42ZM16.86 15.59L15.94 16.95L15.38 16.57L16.3 15.21ZM19.02 14.45L18.11 15.81L17.54 15.42L18.46 14.07ZM17.82 16.24L16.9 17.6L16.33 17.22L17.25 15.86ZM19.98 15.09L19.06 16.45L18.5 16.07L19.41 14.71ZM18.77 16.88L17.85 18.24L17.29 17.86L18.21 16.5Z" +
  "M15.94 7.05L16.86 8.41L16.3 8.79L15.38 7.43ZM17.15 8.84L18.07 10.2L17.51 10.58L16.59 9.22ZM16.9 6.4L19.02 9.55L18.46 9.93L16.33 6.78ZM17.85 5.76L18.77 7.12L18.21 7.5L17.29 6.14ZM19.06 7.55L19.98 8.91L19.41 9.29L18.5 7.93Z" +
  "M8.06 16.95L5.93 13.8L6.49 13.42L8.62 16.57ZM7.1 17.6L6.18 16.24L6.75 15.86L7.67 17.22ZM5.89 15.81L4.98 14.45L5.54 14.07L6.46 15.42ZM6.15 18.24L4.02 15.09L4.59 14.71L6.71 17.86Z";

const CN_STARS =
  "M7.1 5.85L7.63 7.47L9.33 7.47L7.95 8.48L8.48 10.1L7.1 9.1L5.72 10.1L6.25 8.48L4.87 7.47L6.57 7.47Z" +
  "M11.09 4.78L11.05 5.34L11.58 5.55L11.03 5.69L10.99 6.26L10.69 5.78L10.14 5.91L10.5 5.48L10.2 5.0L10.73 5.21Z" +
  "M12.72 6.62L12.49 7.14L12.91 7.52L12.35 7.46L12.12 7.98L12.0 7.42L11.44 7.36L11.93 7.08L11.81 6.52L12.23 6.9Z" +
  "M12.1 8.82L12.28 9.36L12.84 9.36L12.38 9.69L12.56 10.23L12.1 9.9L11.64 10.23L11.82 9.69L11.36 9.36L11.92 9.36Z" +
  "M10.89 10.58L10.85 11.14L11.38 11.35L10.83 11.49L10.79 12.06L10.49 11.58L9.94 11.71L10.3 11.28L10.0 10.8L10.53 11.01Z";

function flagArtwork(language: Language) {
  switch (language) {
    case "pt-BR":
      return (
        <>
          <Circle cx={12} cy={12} r={11} fill="#009739" />
          <Path d="M12 4.2L20.2 12L12 19.8L3.8 12Z" fill="#FFDF00" />
          <Circle cx={12} cy={12} r={4.1} fill="#002776" />
          <Path d="M8.1 10.9A9 9 0 0 1 15.8 13.0" fill="none" stroke="#FFFFFF" strokeWidth={1.1} strokeLinecap="round" />
        </>
      );
    case "en":
      return (
        <>
          <Circle cx={12} cy={12} r={11} fill="#FFFFFF" />
          <Path d={US_STRIPES.join("")} fill="#B22234" />
          <Path d="M12 1A11 11 0 0 0 1.03 12.85L12 12.85Z" fill="#3C3B6E" />
          {US_STARS.map(([cx, cy], index) => (
            <Circle key={index} cx={cx} cy={cy} r={0.55} fill="#FFFFFF" />
          ))}
        </>
      );
    case "es":
      return (
        <>
          <Circle cx={12} cy={12} r={11} fill="#F1BF00" />
          <Path d="M2.47 6.5A11 11 0 0 1 21.53 6.5Z" fill="#AA151B" />
          <Path d="M2.47 17.5A11 11 0 0 0 21.53 17.5Z" fill="#AA151B" />
          <Path d="M6.4 9.6L9.6 9.6L9.6 12.6L8.0 14.3L6.4 12.6Z" fill="#AA151B" />
          <Circle cx={8} cy={11.5} r={0.85} fill="#F1BF00" />
        </>
      );
    case "fr":
      return (
        <>
          <Circle cx={12} cy={12} r={11} fill="#FFFFFF" />
          <Path d="M8.33 1.63A11 11 0 0 0 8.33 22.37Z" fill="#002395" />
          <Path d="M15.67 1.63A11 11 0 0 1 15.67 22.37Z" fill="#ED2939" />
        </>
      );
    case "de":
      return (
        <>
          <Circle cx={12} cy={12} r={11} fill="#DD0000" />
          <Path d="M1.63 8.33A11 11 0 0 1 22.37 8.33Z" fill="#181818" />
          <Path d="M1.63 15.67A11 11 0 0 0 22.37 15.67Z" fill="#FFCE00" />
        </>
      );
    case "it":
      return (
        <>
          <Circle cx={12} cy={12} r={11} fill="#FFFFFF" />
          <Path d="M8.33 1.63A11 11 0 0 0 8.33 22.37Z" fill="#009246" />
          <Path d="M15.67 1.63A11 11 0 0 1 15.67 22.37Z" fill="#CE2B37" />
        </>
      );
    case "ru":
      return (
        <>
          <Circle cx={12} cy={12} r={11} fill="#0039A6" />
          <Path d="M1.63 8.33A11 11 0 0 1 22.37 8.33Z" fill="#FFFFFF" />
          <Path d="M1.63 15.67A11 11 0 0 0 22.37 15.67Z" fill="#D52B1E" />
        </>
      );
    case "ko":
      return (
        <>
          <Circle cx={12} cy={12} r={11} fill="#FFFFFF" />
          <Circle cx={12} cy={12} r={4.2} fill="#CD2E3A" />
          <Path d="M8.52 9.65A4.2 4.2 0 0 0 15.48 14.35A2.1 2.1 0 0 0 12 12A2.1 2.1 0 0 1 8.52 9.65Z" fill="#0047A0" />
          <Path d={KR_TRIGRAMS} fill="#181818" />
        </>
      );
    case "zh-CN":
      return (
        <>
          <Circle cx={12} cy={12} r={11} fill="#DE2910" />
          <Path d={CN_STARS} fill="#FFDE00" />
        </>
      );
    case "ja":
      return (
        <>
          <Circle cx={12} cy={12} r={11} fill="#FFFFFF" />
          <Circle cx={12} cy={12} r={4.6} fill="#BC002D" />
        </>
      );
  }
}

export function LanguageFlag({ language, size = 38 }: { language: Language; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" style={{ width: size, height: size }}>
      {flagArtwork(language)}
      <Circle cx={12} cy={12} r={11} fill="none" stroke="#CBD5E1" strokeWidth={0.8} />
    </Svg>
  );
}
