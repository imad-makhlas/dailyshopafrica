export type IconName = "truck" | "bag" | "menu" | "x" | "next" | "zoom" | "drop" | "feather" | "shine" | "tel" | "flower";

export function LandingIcons() {
  return <svg style={{ position: "absolute", width: 0, height: 0 }} aria-hidden="true">
    <defs>
      <symbol id="ds-truck" viewBox="0 0 24 24"><path d="M3 17H1V5h14v12H8m7-9h4l4 5v4h-2m-6 0h1.5M15 13h8"/><circle cx="5.5" cy="17.5" r="2.5"/><circle cx="18.7" cy="17.5" r="2.5"/></symbol>
      <symbol id="ds-bag" viewBox="0 0 24 24"><path d="M5.5 6.5h13a1.5 1.5 0 0 1 1.5 1.4l1 12.2a1.7 1.7 0 0 1-1.7 1.8H4.7A1.7 1.7 0 0 1 3 20.1L4 7.9a1.5 1.5 0 0 1 1.5-1.4Z"/><path d="M8.5 10V5.5a3.5 3.5 0 0 1 7 0V10"/></symbol>
      <symbol id="ds-menu" viewBox="0 0 24 24"><path d="M2 5h20M2 12h20M2 19h14"/></symbol>
      <symbol id="ds-x" viewBox="0 0 24 24"><path d="M5 5l14 14M5 19 19 5"/></symbol>
      <symbol id="ds-next" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></symbol>
      <symbol id="ds-zoom" viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5M7.5 10.5h6m-3-3v6"/></symbol>
      <symbol id="ds-drop" viewBox="0 0 24 24"><path d="M12 2c-2 4-7 8.5-7 13a7 7 0 1 0 14 0c0-4.5-5-9-7-13Z"/><path d="M8 15a4 4 0 0 0 3 3.7"/></symbol>
      <symbol id="ds-feather" viewBox="0 0 24 24"><path d="m2 22 14-14M5 19v-7l8-8a5 5 0 0 1 7 7l-3 3h-4l2 2-3 3H5Z"/></symbol>
      <symbol id="ds-shine" viewBox="0 0 24 24"><path d="M10 4c1.1 7 2 8 8 9-6 1-7 2-8 9-1-7-2-8-8-9 6-1 7-2 8-9ZM19 1v6m-3-3h6M4 3v4M2 5h4"/></symbol>
      <symbol id="ds-tel" viewBox="0 0 24 24"><path d="M7 3H4a2 2 0 0 0-2 2c0 9 8 17 17 17a2 2 0 0 0 2-2v-3l-5-3-2 2a20 20 0 0 1-6-6l2-2Z"/></symbol>
      <symbol id="ds-flower" viewBox="0 0 24 24"><path d="M12 20c-5-5-5-10 0-17 5 7 5 12 0 17Zm0 0C5 20 2 16 1 8q5 .5 7 3m4 9c7 0 10-4 11-12q-5 .5-7 3"/></symbol>
    </defs>
  </svg>;
}

export function Icon({ name }: { name: IconName }) {
  return <svg aria-hidden="true"><use href={`#ds-${name}`} /></svg>;
}
