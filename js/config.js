/* ============================================================
   NOVENTA AMP: SETTINGS
   This is the only JavaScript file you need to edit by hand.

   Rules of thumb:
   - Keep the "quotes" around text.
   - Keep the comma at the end of each line.
   - File names must match EXACTLY, including capital letters.
   ============================================================ */

const CONFIG = {

  // Name shown in the player's title bar and the browser tab.
  playerName: "NOVENTA AMP",

  // Your artist name (used if a track has no artist of its own).
  artist: "NOVENTA",

  // Your profile picture: shown on the start screen and as the browser tab icon.
  // Use "" for none.
  profileImage: "assets/covers/profile.jpg",

  // Your songs, in playing order.
  // type: "full"    = the whole song
  //       "preview" = a short snippet (shows a PREVIEW tag)
  tracks: [
    {
      title: "Never Did Let You",
      artist: "NOVENTA",
      type: "preview",   // on release day: "full", and src "assets/audio/track1.mp3"
      src: "assets/audio/track1-preview.mp3",
      cover: "assets/covers/track1.jpg",
      background: "assets/backgrounds/track1.svg"   // optional: use "" for the default
    },
    {
      title: "No Guts",
      artist: "NOVENTA",
      type: "preview",
      src: "assets/audio/track2-preview.mp3",
      cover: "assets/covers/track2.png",
      background: "assets/backgrounds/track2.svg"
    }
  ],

  // Paste full web addresses between the quotes, e.g. "https://open.spotify.com/..."
  // While a link is empty (""), its button shows COMING SOON.
  links: {
    presave: "",
    spotify: "",
    appleMusic: "",
    socials: "",
    emailSignup: ""
  },

  // Used when a track has no background, or its image can't be loaded.
  defaultBackground: "assets/backgrounds/default.svg",

  // Small retro click on the main buttons: true = on, false = off.
  clickSounds: true
};
