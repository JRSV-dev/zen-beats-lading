// ============================================================================
// LOCAL FALLBACK (used only if browser blocks fetch() over file://)
// To edit your catalog normally, update:
//   - config.json (producer info & licensing tiers)
//   - beats/beats.json (beats list & video files in beats/)
// ============================================================================

const FALLBACK_CONFIG = {
  producer: {
    artistName: "zen",
    fullName: "zen",
    tagline: "beats, instrumentals & licensing",
    bio: "Original instrumentals produced by zen. Preview tracks directly in the catalog, pick your USD license, and generate your agreement on the spot.",
    whatsappNumber: "5511999999999",
    email: "contact@zenbeats.com",
    paypalLink: "https://paypal.me/zenbeats",
    wiseTag: "https://wise.com/pay/me/zenbeats",
    instagram: "https://instagram.com/zenbeats",
    youtube: "https://www.youtube.com/@ZenOnTheBeat1",
    spotify: "https://open.spotify.com/"
  },
  youtubeSync: {
    enabled: true,
    channelUrl: "https://www.youtube.com/@ZenOnTheBeat1",
    channelHandle: "@ZenOnTheBeat1",
    channelId: "",
    apiKey: "",
    maxResults: 25
  },
  licenses: [
    {
      id: "basica",
      number: "1",
      name: "Basic (MP3)",
      contractTitle: "Basic MP3 License",
      badge: "",
      popular: false,
      files: "Untagged MP3 file (320kbps)",
      limitsSummary: "Up to 50,000 streams + 1 music video",
      streamsLimit: "50,000",
      videosLimit: "1",
      priceUSD: 29.99,
      priceUSDText: "$29.99",
      isExclusive: false,
      features: [
        "Untagged MP3 file (320kbps)",
        "Up to 50,000 audio streams",
        "Up to 1 monetized YouTube music video",
        "Distribution on streaming platforms & live shows",
        "Non-exclusive license agreement included"
      ]
    },
    {
      id: "padrao",
      number: "2",
      name: "Standard (WAV)",
      contractTitle: "Standard WAV License",
      badge: "Best Seller",
      popular: true,
      files: "High-quality WAV + untagged MP3",
      limitsSummary: "Up to 250,000 streams + YouTube monetization",
      streamsLimit: "250,000",
      videosLimit: "2",
      priceUSD: 49.99,
      priceUSDText: "$49.99",
      isExclusive: false,
      features: [
        "WAV (24-bit) + untagged MP3 files",
        "Up to 250,000 audio streams",
        "Up to 2 music videos + YouTube monetization",
        "Studio-ready quality for mixing & mastering",
        "Non-exclusive license agreement included"
      ]
    },
    {
      id: "trackout",
      number: "3",
      name: "Trackout (Stems)",
      contractTitle: "Trackout (Stems) License",
      badge: "",
      popular: false,
      files: "Separated WAV stems (for mixing) + WAV + MP3",
      limitsSummary: "Unlimited streams + live shows & radio",
      streamsLimit: "Unlimited",
      videosLimit: "Unlimited",
      priceUSD: 99.99,
      priceUSDText: "$99.99",
      isExclusive: false,
      features: [
        "Separated WAV stems + WAV + MP3",
        "Unlimited audio streams",
        "Unlimited YouTube music videos",
        "Cleared for live shows, TV & radio",
        "Non-exclusive license agreement included"
      ]
    },
    {
      id: "exclusiva",
      number: "4",
      name: "Exclusive",
      contractTitle: "Exclusive Rights",
      badge: "Optional",
      popular: false,
      files: "All files (Stems + WAV + MP3) + exclusive rights",
      limitsSummary: "Unlimited use. Beat is removed from store",
      streamsLimit: "Unlimited",
      videosLimit: "Unlimited",
      priceUSD: 300.00,
      priceUSDText: "Starting at $300",
      isExclusive: true,
      features: [
        "All files included (Stems + WAV + MP3)",
        "Unlimited commercial use & streams",
        "Beat immediately removed from catalog",
        "Direct negotiation for exclusive contract",
        "Priority support & custom edits"
      ]
    }
  ]
};

const FALLBACK_BEATS = [
  {
    "id": "yt-MalvH9N8GFY",
    "title": "No Safety",
    "rawTitle": "[FREE] Offset x Metro Boomin Type Beat - \"No Safety\" | Hard Trap Beat 2026",
    "genre": "Hard Trap",
    "bpm": 130,
    "key": "Cm",
    "duration": "—",
    "mood": "Offset x Metro Boomin Hard Trap Beat",
    "tags": [
      "Hard Trap",
      "130 BPM",
      "Cm"
    ],
    "coverGradient": [
      "#ff5a1f",
      "#181818"
    ],
    "thumbnail": "https://i.ytimg.com/vi/MalvH9N8GFY/hqdefault.jpg",
    "youtubeId": "MalvH9N8GFY",
    "youtubeUrl": "https://www.youtube.com/watch?v=MalvH9N8GFY",
    "exclusiveSold": false,
    "featured": true
  },
  {
    "id": "yt-c8OkucbH0C4",
    "title": "No Truce",
    "rawTitle": "[FREE] Drake x 21 Savage Type Beat - \"No Truce\" | Hard Diss Track Instrumental 2026",
    "genre": "Hard Trap",
    "bpm": 90,
    "key": "Dm",
    "duration": "—",
    "mood": "Drake x 21 Savage Hard Diss Track Instrumental",
    "tags": [
      "Hard Trap",
      "90 BPM",
      "Dm"
    ],
    "coverGradient": [
      "#7c5cff",
      "#1e1b4b"
    ],
    "thumbnail": "https://i.ytimg.com/vi/c8OkucbH0C4/hqdefault.jpg",
    "youtubeId": "c8OkucbH0C4",
    "youtubeUrl": "https://www.youtube.com/watch?v=c8OkucbH0C4",
    "exclusiveSold": false,
    "featured": false
  },
  {
    "id": "yt-qDfCteXnMa8",
    "title": "Sierra",
    "rawTitle": "[FREE] Guitar Trap Type Beat - \"Sierra\" | Mexican Guitar Trap 2026",
    "genre": "Guitar Trap",
    "bpm": 130,
    "key": "—",
    "duration": "—",
    "mood": "Guitar Trap Mexican Guitar Trap",
    "tags": [
      "Guitar Trap",
      "130 BPM",
      "Beat"
    ],
    "coverGradient": [
      "#e63946",
      "#2b0912"
    ],
    "thumbnail": "https://i.ytimg.com/vi/qDfCteXnMa8/hqdefault.jpg",
    "youtubeId": "qDfCteXnMa8",
    "youtubeUrl": "https://www.youtube.com/watch?v=qDfCteXnMa8",
    "exclusiveSold": false,
    "featured": false
  },
  {
    "id": "yt-3MarkP9gEPw",
    "title": "Freak",
    "rawTitle": "[FREE] Dark Trap Type Beat 2026 - \"Freak\" | Aggressive Rap Beat",
    "genre": "Trap",
    "bpm": 157,
    "key": "Em",
    "duration": "—",
    "mood": "Dark Trap Aggressive Rap Beat",
    "tags": [
      "Trap",
      "157 BPM",
      "Em"
    ],
    "coverGradient": [
      "#06b6d4",
      "#0c2233"
    ],
    "thumbnail": "https://i.ytimg.com/vi/3MarkP9gEPw/hqdefault.jpg",
    "youtubeId": "3MarkP9gEPw",
    "youtubeUrl": "https://www.youtube.com/watch?v=3MarkP9gEPw",
    "exclusiveSold": false,
    "featured": false
  },
  {
    "id": "yt-MQVQMhW4tU4",
    "title": "NO PRICE",
    "rawTitle": "[FREE] Guitar Type Beat – \"NO PRICE\" | Melodic Trap 2026",
    "genre": "Guitar Trap",
    "bpm": 120,
    "key": "F#m",
    "duration": "—",
    "mood": "Guitar Melodic Trap",
    "tags": [
      "Guitar Trap",
      "120 BPM",
      "F#m"
    ],
    "coverGradient": [
      "#f59e0b",
      "#291d06"
    ],
    "thumbnail": "https://i.ytimg.com/vi/MQVQMhW4tU4/hqdefault.jpg",
    "youtubeId": "MQVQMhW4tU4",
    "youtubeUrl": "https://www.youtube.com/watch?v=MQVQMhW4tU4",
    "exclusiveSold": false,
    "featured": false
  },
  {
    "id": "yt-qJ9QF6GeWmY",
    "title": "MY WAY",
    "rawTitle": "[FREE] Trap Type Beat – \"MY WAY\" | Melodic Trap 2026",
    "genre": "Trap",
    "bpm": 130,
    "key": "—",
    "duration": "—",
    "mood": "Trap Melodic Trap",
    "tags": [
      "Trap",
      "130 BPM",
      "Beat"
    ],
    "coverGradient": [
      "#ff5a1f",
      "#181818"
    ],
    "thumbnail": "https://i.ytimg.com/vi/qJ9QF6GeWmY/hqdefault.jpg",
    "youtubeId": "qJ9QF6GeWmY",
    "youtubeUrl": "https://www.youtube.com/watch?v=qJ9QF6GeWmY",
    "exclusiveSold": false,
    "featured": false
  },
  {
    "id": "yt-sYm2jcpiNe4",
    "title": "MVP",
    "rawTitle": "[FREE] Trap Type Beat – \"MVP\" | Melodic Trap 2026",
    "genre": "Trap",
    "bpm": 130,
    "key": "—",
    "duration": "—",
    "mood": "Trap Melodic Trap",
    "tags": [
      "Trap",
      "130 BPM",
      "Beat"
    ],
    "coverGradient": [
      "#7c5cff",
      "#1e1b4b"
    ],
    "thumbnail": "https://i.ytimg.com/vi/sYm2jcpiNe4/hqdefault.jpg",
    "youtubeId": "sYm2jcpiNe4",
    "youtubeUrl": "https://www.youtube.com/watch?v=sYm2jcpiNe4",
    "exclusiveSold": false,
    "featured": false
  },
  {
    "id": "yt-EXfOktHeQAo",
    "title": "FEELLING",
    "rawTitle": "[FREE] Trap Type Beat – \"FEELLING\" | Melodic Trap 2026",
    "genre": "Trap",
    "bpm": 130,
    "key": "—",
    "duration": "—",
    "mood": "Trap Melodic Trap",
    "tags": [
      "Trap",
      "130 BPM",
      "Beat"
    ],
    "coverGradient": [
      "#e63946",
      "#2b0912"
    ],
    "thumbnail": "https://i.ytimg.com/vi/EXfOktHeQAo/hqdefault.jpg",
    "youtubeId": "EXfOktHeQAo",
    "youtubeUrl": "https://www.youtube.com/watch?v=EXfOktHeQAo",
    "exclusiveSold": false,
    "featured": false
  },
  {
    "id": "yt-PEHEUp5ZpR4",
    "title": "FOCUS",
    "rawTitle": "[FREE] Trap Type Beat – \"FOCUS\" | Melodic Trap 2026",
    "genre": "Trap",
    "bpm": 130,
    "key": "—",
    "duration": "—",
    "mood": "Trap Melodic Trap",
    "tags": [
      "Trap",
      "130 BPM",
      "Beat"
    ],
    "coverGradient": [
      "#06b6d4",
      "#0c2233"
    ],
    "thumbnail": "https://i.ytimg.com/vi/PEHEUp5ZpR4/hqdefault.jpg",
    "youtubeId": "PEHEUp5ZpR4",
    "youtubeUrl": "https://www.youtube.com/watch?v=PEHEUp5ZpR4",
    "exclusiveSold": false,
    "featured": false
  },
  {
    "id": "yt-fKDh9g1vsyI",
    "title": "OVERDOSE",
    "rawTitle": "[FREE] Trap Type Beat – \"OVERDOSE\" | Melodic Trap 2026",
    "genre": "Trap",
    "bpm": 130,
    "key": "—",
    "duration": "—",
    "mood": "Trap Melodic Trap",
    "tags": [
      "Trap",
      "130 BPM",
      "Beat"
    ],
    "coverGradient": [
      "#f59e0b",
      "#291d06"
    ],
    "thumbnail": "https://i.ytimg.com/vi/fKDh9g1vsyI/hqdefault.jpg",
    "youtubeId": "fKDh9g1vsyI",
    "youtubeUrl": "https://www.youtube.com/watch?v=fKDh9g1vsyI",
    "exclusiveSold": false,
    "featured": false
  },
  {
    "id": "yt-UqUSkRfzQ8w",
    "title": "OVER",
    "rawTitle": "[FREE] Guitar Trap Type Beat – \"OVER\" | Melodic Trap 2026",
    "genre": "Guitar Trap",
    "bpm": 130,
    "key": "—",
    "duration": "—",
    "mood": "Guitar Trap Melodic Trap",
    "tags": [
      "Guitar Trap",
      "130 BPM",
      "Beat"
    ],
    "coverGradient": [
      "#ff5a1f",
      "#181818"
    ],
    "thumbnail": "https://i.ytimg.com/vi/UqUSkRfzQ8w/hqdefault.jpg",
    "youtubeId": "UqUSkRfzQ8w",
    "youtubeUrl": "https://www.youtube.com/watch?v=UqUSkRfzQ8w",
    "exclusiveSold": false,
    "featured": false
  },
  {
    "id": "yt-RUXgQikNV4Q",
    "title": "My Neck Snow",
    "rawTitle": "[FREE] Hard Trap Type Beat – \"My Neck Snow\" | Hard Trap 2026",
    "genre": "Hard Trap",
    "bpm": 130,
    "key": "—",
    "duration": "—",
    "mood": "Hard Trap Hard Trap",
    "tags": [
      "Hard Trap",
      "130 BPM",
      "Beat"
    ],
    "coverGradient": [
      "#7c5cff",
      "#1e1b4b"
    ],
    "thumbnail": "https://i.ytimg.com/vi/RUXgQikNV4Q/hqdefault.jpg",
    "youtubeId": "RUXgQikNV4Q",
    "youtubeUrl": "https://www.youtube.com/watch?v=RUXgQikNV4Q",
    "exclusiveSold": false,
    "featured": false
  },
  {
    "id": "yt-jxdriB5NKBQ",
    "title": "Tell Me Why",
    "rawTitle": "[FREE] R&B Trap Type Beat – \"Tell Me Why\" | Trap 2026",
    "genre": "R&B Trap",
    "bpm": 130,
    "key": "—",
    "duration": "—",
    "mood": "R&B Trap Trap",
    "tags": [
      "R&B Trap",
      "130 BPM",
      "Beat"
    ],
    "coverGradient": [
      "#e63946",
      "#2b0912"
    ],
    "thumbnail": "https://i.ytimg.com/vi/jxdriB5NKBQ/hqdefault.jpg",
    "youtubeId": "jxdriB5NKBQ",
    "youtubeUrl": "https://www.youtube.com/watch?v=jxdriB5NKBQ",
    "exclusiveSold": false,
    "featured": false
  },
  {
    "id": "yt-lTEhrJGjbp4",
    "title": "Be Happy",
    "rawTitle": "[FREE] Pop Type Beat – \"Be Happy\" | Happy Pop 2026",
    "genre": "Pop",
    "bpm": 130,
    "key": "—",
    "duration": "—",
    "mood": "Pop Happy Pop",
    "tags": [
      "Pop",
      "130 BPM",
      "Beat"
    ],
    "coverGradient": [
      "#06b6d4",
      "#0c2233"
    ],
    "thumbnail": "https://i.ytimg.com/vi/lTEhrJGjbp4/hqdefault.jpg",
    "youtubeId": "lTEhrJGjbp4",
    "youtubeUrl": "https://www.youtube.com/watch?v=lTEhrJGjbp4",
    "exclusiveSold": false,
    "featured": false
  },
  {
    "id": "yt-rQ6T73mMRO0",
    "title": "Love You",
    "rawTitle": "[FREE] R&B Trap Type Beat – \"Love You\" | Emotional Trap 2026",
    "genre": "R&B Trap",
    "bpm": 130,
    "key": "—",
    "duration": "—",
    "mood": "R&B Trap Emotional Trap",
    "tags": [
      "R&B Trap",
      "130 BPM",
      "Beat"
    ],
    "coverGradient": [
      "#f59e0b",
      "#291d06"
    ],
    "thumbnail": "https://i.ytimg.com/vi/rQ6T73mMRO0/hqdefault.jpg",
    "youtubeId": "rQ6T73mMRO0",
    "youtubeUrl": "https://www.youtube.com/watch?v=rQ6T73mMRO0",
    "exclusiveSold": false,
    "featured": false
  }
];
