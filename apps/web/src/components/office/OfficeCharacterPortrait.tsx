/* oxlint-disable shadcn/no-raw-colors -- Pixel artwork uses its own illustration palette. */
import type { CharacterAppearance } from "./officeAppearance";

export function OfficeCharacterPortrait({
  appearance,
  avatar = false,
}: {
  appearance: CharacterAppearance;
  avatar?: boolean;
}) {
  const human = appearance.species === "human";
  return (
    <svg
      viewBox={avatar ? "24 2 112 112" : "0 0 160 200"}
      role="img"
      aria-label={`Still portrait of ${appearance.name || "your resident"}, ${appearance.species}, wearing ${appearance.outfit}`}
      shapeRendering="crispEdges"
      className="h-full w-full"
    >
      <ellipse cx="80" cy="183" rx="43" ry="8" fill="#647786" opacity="0.16" />
      <path fill="#9b849e" d="M31 174h98v13H31z" />
      <path fill="#c9b2c8" d="M25 167h110v10H25z" />
      {appearance.species === "cat" ? (
        <path fill={appearance.skin} d="M107 125h12v-8h7v-18h-8v11h-10v8h-8v14h9z" />
      ) : null}
      {appearance.species === "bunny" ? (
        <path fill={appearance.skin} d="M108 124h9v7h4v10h-4v5h-13v-8h-4v-9h8z" />
      ) : null}
      <path fill={appearance.trousers} d="M58 126h19v31H58zm25 0h19v31H83z" />
      <path fill="#eee7d8" d="M54 153h25v13H50v-8h4zm29 0h25v5h4v8H83z" />
      <path fill="#9e9b96" d="M50 163h29v4H50zm33 0h29v4H83z" />
      <path
        fill={appearance.shirt}
        d="M54 90h52v43H54zM42 97h13v24H38v-17h4zm63 0h13v7h4v17h-17z"
      />
      <path fill={appearance.skin} d="M38 119h16v17H38zm68 0h16v17h-16zM71 81h18v15H71z" />
      <path fill="#000000" opacity="0.08" d="M54 126h52v7H54zM42 97h7v24h-7zm69 0h7v24h-7z" />
      {appearance.outfit === "hoodie" ? (
        <g>
          <path fill={appearance.accent} d="M66 115h28v11H66zm5-20h3v15h-3zm15 0h3v15h-3z" />
          <path fill={appearance.shirt} d="M61 86h38v8H61z" />
        </g>
      ) : appearance.outfit === "overalls" ? (
        <g>
          <path fill={appearance.trousers} d="M62 107h36v26H62zm0-16h6v21h-6zm30 0h6v21h-6z" />
          <path fill={appearance.accent} d="M63 108h4v4h-4zm30 0h4v4h-4z" />
        </g>
      ) : null}
      {appearance.accessories.includes("scarf") ? (
        <path fill={appearance.accent} d="M55 89h50v9H55zm32 4h11v24H87z" />
      ) : null}
      <path fill={appearance.skin} d="M53 39h54v7h6v35h-6v7H53v-7h-6V46h6z" />
      {human ? (
        <g fill={appearance.skin}>
          <path d="M41 57h8v17h-8zm70 0h8v17h-8z" />
        </g>
      ) : appearance.species === "cat" ? (
        <g>
          <path fill={appearance.skin} d="M48 44V21h8v7h8v7h7v9zm41 0v-9h7v-7h8v-7h8v23z" />
          <path fill="#d99caa" d="M53 36v-7h4v7h5v5h-9zm45 0h5v-7h4v12h-9z" />
        </g>
      ) : (
        <g>
          <path fill={appearance.skin} d="M53 42V13h4V7h12v6h4v29zm34 0V13h4V7h12v6h4v29z" />
          <path fill="#d99caa" d="M59 15h8v27h-8zm34 0h8v27h-8z" />
        </g>
      )}
      {human && appearance.hairstyle !== "none" ? (
        <g fill={appearance.hair}>
          <path d="M49 35h62v16h-9v-5H57v9h-8zM47 46h7v15h-7zm60 0h6v15h-6z" />
          {appearance.hairstyle === "curly" ? (
            <path d="M48 31h14v-5h15v5h10v-5h15v5h11v14H48z" />
          ) : appearance.hairstyle === "bun" ? (
            <path d="M80 21h19v5h5v12H77V26h3z" />
          ) : appearance.hairstyle === "swept" ? (
            <path d="M51 39h41v8H79v7H63v7H51z" />
          ) : null}
        </g>
      ) : null}
      <path fill="#303744" d="M62 59h5v8h-5zm31 0h5v8h-5z" />
      <path fill="#fffaf0" d="M63 59h2v3h-2zm31 0h2v3h-2z" />
      <path fill="#d99791" d="M54 71h10v4H54zm42 0h10v4H96z" />
      {human ? (
        <path fill="#865c58" d="M75 76h10v3H75z" />
      ) : (
        <g>
          <path fill="#f6e6d6" d="M67 70h26v12H67z" />
          <path fill="#c78b95" d="M77 69h6v4h-6z" />
          <path
            fill={appearance.hair}
            d="M48 72h17v2H48zm-2 6h19v2H46zm49-6h17v2H95zm0 6h19v2H95z"
          />
          {appearance.species === "bunny" ? (
            <path fill="#fffaf0" d="M76 80h8v6h-8z" />
          ) : (
            <path fill="#865c58" d="M76 77h8v2h-8z" />
          )}
        </g>
      )}
      {appearance.accessories.includes("glasses") ? (
        <g fill="none" stroke={appearance.accent} strokeWidth="3">
          <path d="M56 55h18v17H56zm30 0h18v17H86zM74 61h12" />
        </g>
      ) : null}
      {appearance.accessories.includes("headphones") ? (
        <g fill={appearance.accent}>
          <path d="M43 47h7v29H40V53h3zm67 0h7v6h3v23h-10zM46 36h68v5H46zM43 41h6v10h-6zm68 0h6v10h-6z" />
        </g>
      ) : null}
      {appearance.accessories.includes("hat") ? (
        <g fill={appearance.accent}>
          <path d="M48 33h64v8H48zM59 18h42v18H59z" />
          <path fill="#000000" opacity="0.1" d="M59 29h42v5H59z" />
        </g>
      ) : null}
      {appearance.accessories.includes("badge") ? (
        <g>
          <path fill={appearance.accent} d="M93 103h8v12h-8z" />
          <path fill="#fffaf0" d="M95 106h4v3h-4z" />
        </g>
      ) : null}
    </svg>
  );
}
