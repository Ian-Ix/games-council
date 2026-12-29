/* The player pictures, 64 by 64. Which player has which one is saved with the player in the sheet.
   The parts named with data-p are the ones that move in the winner's moment (party.js). */
'use strict';
IGC.ICONS = {
  gorilla: { name: 'Silverback gorilla', art: `
    <g data-p="body"><path fill="#c3cad4" d="M3 62c-1-17 8-27 18-28h22c10 1 19 11 18 28z"/>
    <path fill="#e6eaf0" d="M9 44c3-5 7-8 12-9l3 5c-6 0-10 4-14 9zM55 44c-3-5-7-8-12-9l-3 5c6 0 10 4 14 9z"/>
    <path fill="#30323b" d="M17 62c-1-10 5-17 15-17s16 7 15 17z"/></g>
    <g data-p="head"><ellipse cx="13.500" cy="27" rx="4.500" ry="5.500" fill="#30323b"/><ellipse cx="50.500" cy="27" rx="4.500" ry="5.500" fill="#30323b"/>
    <ellipse cx="13.500" cy="27" rx="2.200" ry="3" fill="#6c6f7c"/><ellipse cx="50.500" cy="27" rx="2.200" ry="3" fill="#6c6f7c"/>
    <path fill="#30323b" d="M32 2c9 0 14 6 16 14 1.500 5 2 9 2 14 0 14-8 22-18 22s-18-8-18-22c0-5 .5-9 2-14 2-8 7-14 16-14z"/>
    <path fill="#767a88" d="M32 19c-3-3-13-3-14 4-.5 4 1 6 2 8-3 3-4 6-4 9 0 7 7 11 16 11s16-4 16-11c0-3-1-6-4-9 1-2 2.500-4 2-8-1-7-11-7-14-4z"/>
    <path fill="#4a4d59" d="M17 22c2-6 11-6 15-2 4-4 13-4 15 2 .6 2-1 3-3 2.500-4-1.500-8-1.500-12 .5-4-2-8-2-12-.5-2 .5-3.600-.5-3-2.500z"/>
    <circle cx="24.500" cy="28" r="2.700" fill="#17131c"/><circle cx="39.500" cy="28" r="2.700" fill="#17131c"/><circle cx="25.300" cy="27.200" r=".9" fill="#fff"/><circle cx="40.300" cy="27.200" r=".9" fill="#fff"/>
    <path fill="#5a5d6a" d="M32 30c4 0 9 3 9 7 0 3-4 4-9 4s-9-1-9-4c0-4 5-7 9-7z"/>
    <ellipse cx="27.800" cy="36.800" rx="2.600" ry="2" fill="#17131c"/><ellipse cx="36.200" cy="36.800" rx="2.600" ry="2" fill="#17131c"/></g>
    <path fill="none" stroke="#17131c" stroke-width="1.800" stroke-linecap="round" d="M23 45c5 2.500 13 2.500 18 0"/>` },
  shihtzu: { name: 'Shih tzu', art: `
    <g data-p="ear1"><path fill="#c98a4b" d="M17 15C6 17 3 30 4 45c.4 6 4 10 7 9 5-2 9-12 10-24z"/><path fill="#a96f35" d="M9 30c-1 8-1 15 2 21"/></g>
    <g data-p="ear2"><path fill="#c98a4b" d="M47 15c11 2 14 15 13 30-.4 6-4 10-7 9-5-2-9-12-10-24z"/><path fill="#a96f35" d="M55 30c1 8 1 15-2 21"/></g>
    <path fill="#fff7ea" d="M32 9c12 0 19 8 20 20 1 14 1 22-3 27-3 3-5 1-7 3-3 3-6 1-10 3-4-2-7 0-10-3-2-2-4 0-7-3-4-5-4-13-3-27 1-12 8-20 20-20z"/>
    <path fill="#dd9f5c" d="M29 12C19 11 13 18 12 29c-.3 5 1 8 4 8 6 0 12-6 13-14zM35 12c10-1 16 6 17 17 .3 5-1 8-4 8-6 0-12-6-13-14z"/>
    <path fill="#dd9f5c" d="M14 19c1-5 4-8 7-10l-1-4c3 0 5 1 7 2l1-4c3 1 5 2 6 4l4-3c1 2 1 4 1 5l5-1c-1 2-1 3-2 4 4 2 7 5 8 9-4-3-8-4-11-4 1 2 1 3 1 5-3-3-5-4-8-4 0 2-1 4-2 5-1-3-3-5-5-5-2 0-3 2-4 4-1-2-1-3 0-5-3 0-5 1-7 2z"/>
    <path fill="#f0c48e" d="M25 10c2-1 4-1 5 1-2 0-4 1-5 3-1-1-1-3 0-4zM36 9c2-1 5 0 6 3-2-1-4-1-6 0z"/>
    <circle cx="22.500" cy="30" r="4.600" fill="#2a1a16"/><circle cx="41.500" cy="30" r="4.600" fill="#2a1a16"/><circle cx="24" cy="28.500" r="1.500" fill="#fff"/><circle cx="43" cy="28.500" r="1.500" fill="#fff"/>
    <path fill="#fff" d="M32 33c-3 0-6 1-9 4-5 4-7 11-6 17 4-1 6-3 8-5 1 3 3 5 7 5s6-2 7-5c2 2 4 4 8 5 1-6-1-13-6-17-3-3-6-4-9-4z"/>
    <path fill="none" stroke="#dccfbd" stroke-width="1.300" stroke-linecap="round" d="M23 42c-2 3-3 6-3 9M41 42c2 3 3 6 3 9M27 45c-1 1-1 3-2 4M37 45c1 1 1 3 2 4M20 58c0-2 0-3 1-4M44 58c0-2 0-3-1-4"/>
    <g data-p="tongue"><path fill="#f0798b" d="M29 45h6v3.500a3 3 0 0 1-6 0z"/></g>
    <path fill="none" stroke="#2a1a16" stroke-width="1.500" stroke-linecap="round" d="M32 40v3c-1 2-4 2.500-6 1M32 43c1 2 4 2.500 6 1"/>
    <path fill="#1f6fd6" d="M13 52.500c5 5 12 7 19 7s14-2 19-7l1.500 4c-5.500 5-12.500 7.500-20.500 7.500s-15-2.500-20.500-7.500z"/><circle cx="32" cy="62" r="2.800" fill="#f7c325" stroke="#b9851a" stroke-width=".8"/>
    <path fill="#2a1a16" d="M32 41c-3 0-5-2.500-5-4.500 0-1.500 2-2.500 5-2.500s5 1 5 2.500c0 2-2 4.500-5 4.500z"/>` },
  meatball: { name: 'Meatball on spaghetti', art: `
    <g data-p="plate"><ellipse cx="32" cy="53" rx="30" ry="8.500" fill="#b9c4d6"/><ellipse cx="32" cy="51" rx="30" ry="8.500" fill="#eef3fa"/><ellipse cx="32" cy="50.500" rx="23" ry="5.500" fill="#cfd9e8"/>
    <path fill="#f3b93a" d="M5 47c-1-7 3-11 8-12 2-5 9-7 19-7s17 2 19 7c5 1 9 5 8 12-1 6-12 9-27 9S6 53 5 47z"/>
    <path fill="none" stroke="#d1901c" stroke-width="1.700" stroke-linecap="round" d="M7 44c-1 5 0 7 3 8M57 44c1 5 0 7-3 8M11 47c4-9 12-9 16-3s10 6 13-1 9-6 12 1M10 42c5 3 8 9 16 9M54 42c-4 3-8 9-17 9M19 37c-3 3-1 7 3 8M46 37c3 3 1 7-3 8M26 53c3-3 9-3 13 0"/>
    <path fill="none" stroke="#ffdd7e" stroke-width="1.700" stroke-linecap="round" d="M14 44c3-5 9-5 12 0M36 50c5 0 8-4 10-7M17 50c-2-1-4-2-5-4M52 47c-1 2-3 3-6 4"/>
    <path fill="#c8301c" d="M16 32c2-4 7-6 16-6s14 2 16 6c1 3-1 4-3 4s-2 4-5 4-3-3-5-3-2 4-5 4-3-4-6-4-3 3-5 3-1-4-2-4-2-1-1-4z"/></g>
    <g data-p="ball"><circle cx="32" cy="20.500" r="17.500" fill="#8a4726"/>
    <path fill="#6d3419" d="M49.300 18A17.500 17.500 0 0 1 17 29.500C28 35 43 32 49.300 18z"/>
    <path fill="#b0663c" d="M20 14c2-5 7-8 12-8 2 0 3 2 1 3-5 1-7 3-9 7-1 2-5 1-4-2z"/>
    <path fill="#5a2912" d="M36 12l3 1-1 2-3-1zM27 21l3-1 1 2-3 1zM40 21l2 2-2 1-2-1zM34 27l3-1 1 2-3 1zM22 25l2 1-1 2-2-1z"/>
    <path fill="#c8301c" d="M31 4c8-1 14 3 15 8 0 3-3 2.500-4 1.500-1.500-1-3 0-3 2 0 3-4 3-4 0 0-2-3-3-5-1s-4 1-5-.500-4 0-5.500-1C17 11 23 5 31 4z"/>
    <path fill="#ec6a50" d="M24 9c3-3 7-4 10-3 1 1 0 2-1 2-3 0-5 1-7 2s-3 0-2-1z"/></g>` },
  drink: { name: 'Green drink', art: `
    <g data-p="straw"><path fill="none" stroke="#a5141d" stroke-width="7" stroke-linejoin="round" d="M33 26l5.500-19.500L52 3"/><path fill="none" stroke="#e8323c" stroke-width="5" stroke-linejoin="round" d="M33 26l5.500-19.500L51.200 3.200"/><path fill="none" stroke="#ff8f8f" stroke-width="1.300" stroke-linejoin="round" d="M33.500 18l3.600-12.600L50.500 2"/></g>
    <path fill="#e2f3f7" d="M13 17h38l-5 42c-.3 2-2 3-4 3H22c-2 0-3.700-1-4-3z"/>
    <path fill="#1ac8a2" d="M14.600 25h34.800l-4 33c-.2 1.500-1.500 2.500-3 2.500H21.600c-1.500 0-2.800-1-3-2.500z"/>
    <path fill="#0ba48a" d="M37 60.500l5-35.500h7.400l-4 33c-.2 1.500-1.500 2.500-3 2.500z"/>
    <path fill="#74eac8" d="M14.600 25h34.800l-.4 3.500H15z"/>
    <path fill="#0b8d78" d="M31.500 25h5l-6 24h-5z"/>
    <g data-p="ice"><path fill="#bbf6e2" d="M21 31l8-2 2 7-8 2zM34 35l7 2-2 7-7-2zM23 44l7 1-1 7-7-1z" opacity=".85"/></g>
    <path fill="#fff" d="M18 23l3.500 32c.2 1.500 2.600 1.300 2.500-.2L21.500 23z" opacity=".75"/>
    <g data-p="fizz"><circle cx="35" cy="50" r="1.600" fill="#cdfbec"/><circle cx="39" cy="54" r="1.200" fill="#cdfbec"/><circle cx="33" cy="56" r="1.200" fill="#cdfbec"/></g>
    <g data-p="lid"><path fill="#fff" stroke="#9fbfcb" stroke-width="1.500" d="M11 14h42a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2z"/></g>
    <path fill="none" stroke="#8fb4c2" stroke-width="1.500" stroke-linejoin="round" d="M13.300 20l4.700 39c.3 2 2 3 4 3h20c2 0 3.700-1 4-3l4.700-39"/>` },
  conure: { name: 'Pineapple conure', art: `
    <g data-p="bird"><path fill="#8a1f2f" d="M20 43L6 61c-1 1.500 1 3 2.500 2L28 51z"/><path fill="#b53a45" d="M24 46L12 62c-.5 1 1 1.500 2 1l15-12z"/></g>
    <rect x="16" y="54.500" width="44" height="5" rx="2.500" fill="#8b5a2f"/><rect x="16" y="54.500" width="44" height="2" rx="1" fill="#ab7643"/>
    <g data-p="bird"><path fill="#f2b632" d="M34 14c12 0 18 9 17 22-1 12-7 19-16 19S20 49 21 37z"/>
    <path fill="#e8642c" d="M49 41c-1 9-6 14-14 14-4 0-7-1-9-4 9 1 17-2 23-10z"/>
    <path fill="none" stroke="#cf7d15" stroke-width="1.400" stroke-linecap="round" d="M38 27c1 2 3 2 4 0 1 2 3 2 4 0 1 2 3 2 4 0M36 32c1 2 3 2 4 0 1 2 3 2 4 0 1 2 3 2 4 0M38 37c1 2 3 2 4 0 1 2 3 2 4 0 1 2 3 2 4 0M36 42c1 2 3 2 4 0 1 2 3 2 4 0"/>
    <path fill="#6cbc38" d="M25 19c-3 4-6 9-7 16-1 8 1 15 6 18l9-4c-6-8-7-18-2-26l8 3c4 1 8 0 10-2-4 1-9 1-13-1-5-2-8-3-11-4z"/>
    <g data-p="wing"><path fill="#57ad2f" d="M27 22c9 2 13 9 12 17-1 7-8 13-19 13-3 0-4-2-2-4 2-3 1-6 1-11 0-7 2-13 8-15z"/>
    <path fill="#8ed14a" d="M27 22c6 1 10 5 11 10-6-3-13-2-18 3 0-6 2-11 7-13z"/>
    <path fill="none" stroke="#2f7d1f" stroke-width="1.500" stroke-linecap="round" d="M23 36c4-2 9-2 12 0M22 41c4-1 8-1 12 1M21 46c4-1 7-1 10 1"/>
    <path fill="#1f7f8e" d="M20 52c-3 0-4-2-2-4 5 2 11 1 15-2-3 4-8 6-13 6z"/></g>
    <g data-p="head"><path fill="#17814a" d="M36 3c10 0 16 7 15 16-.6 6-5 9-12 9-9 0-15-4-15-12 0-7 5-13 12-13z"/>
    <path fill="#3fae6e" d="M37 3c6 0 11 3 13 8-5-3-14-4-20-1 1-4 3-7 7-7z"/>
    <path fill="#8ed14a" d="M25.500 20c3 5 9 8 15 8-5 3-14 2-17-3z"/>
    <ellipse cx="35.500" cy="22.600" rx="5.600" ry="4.200" fill="#f47b20" transform="rotate(14 35.500 22.600)"/><ellipse cx="34.600" cy="21.700" rx="2.800" ry="1.700" fill="#ffa95c" transform="rotate(14 34.600 21.700)"/>
    <path fill="#4a4048" d="M47 9c7-1 11 4 10 11-.3 3-2 5-3.500 5-1 0-.5-3-2.500-4-3-1-6-2-6-6 0-3 0-5.500 2-6z"/><path fill="#6d606b" d="M48 11c4-.5 7 2 7 6-2-3-5-4-9-3 0-2 .5-3 2-3z"/>
    <circle cx="39.500" cy="14.500" r="5" fill="#fff"/><circle cx="40" cy="14.500" r="3.100" fill="#241a1e"/><circle cx="41.100" cy="13.400" r="1.100" fill="#fff"/></g>
    <path fill="none" stroke="#6d606b" stroke-width="2.600" stroke-linecap="round" d="M32 53v4M36 53v4M42 52v5M46 52v5"/></g>` },
  foot: { name: 'Foot in a ball cap', art: `
    <path fill="#e79a6b" d="M62 38v13c0 6-4 9-10 9H18C9 60 3 57 3 51c0-4 3-6 7-7 10-2 21-6 24-15 1-4 0-7 0-10h28z"/>
    <path fill="#f9bf92" d="M60 19v31c0 5-3 7.500-8 7.500H18c-8 0-13-2.500-13-6.500 0-3 2-4.500 6-5.500 11-2 22-6 25-16 1-4 0-7 0-10.500z"/>
    <g data-p="toes" fill="#f9bf92" stroke="#d6824f" stroke-width="1.500"><circle cx="9.500" cy="47" r="7.500"/><circle cx="19" cy="49.500" r="5"/><circle cx="26.500" cy="50.500" r="4.400"/><circle cx="33.200" cy="51.300" r="3.900"/><circle cx="39.200" cy="52" r="3.400"/></g>
    <path fill="#fff" stroke="#d6824f" stroke-width=".8" d="M5 45c0-3 2-4.500 4.500-4.500S14 42 14 45c-3 1-6 1-9 0z"/>
    <circle cx="43" cy="29" r="3" fill="#2a1a16"/><circle cx="54" cy="29" r="3" fill="#2a1a16"/><circle cx="44" cy="28" r="1" fill="#fff"/><circle cx="55" cy="28" r="1" fill="#fff"/>
    <path fill="none" stroke="#2a1a16" stroke-width="2" stroke-linecap="round" d="M43 36c3 4 8 4 11 0"/>
    <g data-p="cap"><path fill="#1f5fc4" d="M36 21C35 8 40 1.500 49.500 1.500S64 8.500 62.800 21z"/>
    <path fill="#3f82e6" d="M38.500 18C38 9 42 4 48 3.500c-4 4-5.500 9-5.500 14.500z"/>
    <path fill="none" stroke="#123f8c" stroke-width="1.300" stroke-linecap="round" d="M49.500 3c-4.500 4-6 10-6 16M49.500 3c4.500 4 6.500 10 6.500 16"/>
    <circle cx="49.500" cy="2" r="2.200" fill="#123f8c"/>
    <path fill="#123f8c" d="M62.900 18.500c.2 1.200 0 2.700-.4 4H37c-6-.5-12 .5-17.500 4-2 1.200-4-.5-3-2.700C19.500 17.500 28 14.500 37 16.500c8 1.500 17 2 25.900 2z"/>
    <path fill="#2f6fd6" d="M61.500 19.500c-9 .3-17-.2-24.500-1.500-8-1.300-15 .8-18.300 5.500 5.300-3 11.300-3.700 18.300-3z"/></g>` }
};
