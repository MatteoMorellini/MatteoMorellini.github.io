// From the SongFinder report (github.com/MatteoMorellini/SongFinder, docs/report.pdf), 500 queries per condition.
// Accuracy is the report's Table 3, adjusted for duplicate recordings in the collection.
export const CONDITIONS = [
  { c: 'Clean, 10 s', group: 'clean', shazam: [100.0, 459.5, 0.514], grafp: [98.8, 234.2, 0.681] },
  { c: 'Clean, 5 s', group: 'clean', shazam: [100.0, 256.9, 0.369], grafp: [98.0, 109.6, 0.61] },
  { c: 'Clean, 3 s', group: 'clean', shazam: [100.0, 182.3, 0.26], grafp: [98.6, 82.0, 0.544] },
  { c: 'Noise, 10 dB', group: 'noise', shazam: [97.8, 449.3, 0.396], grafp: [98.6, 235.2, 0.611] },
  { c: 'Noise, 5 dB', group: 'noise', shazam: [97.4, 438.6, 0.344], grafp: [98.6, 234.0, 0.56] },
  { c: 'Noise, 0 dB', group: 'noise', shazam: [87.8, 422.9, 0.269], grafp: [95.8, 234.4, 0.431] },
  { c: 'Reverb', group: 'reverb', shazam: [91.0, 445.8, 0.123], grafp: [98.4, 233.6, 0.534] },
  { c: 'Reverb + noise 5 dB', group: 'reverb', shazam: [80.4, 407.1, 0.085], grafp: [98.0, 233.3, 0.418] },
];
// Table 6: Shazam-style query hash budget (10 clean 10 s queries). [max hashes, accuracy %, confidence, query ms]
export const BUDGET = [
  [50, 100, 0.207, 134], [100, 100, 0.289, 129], [200, 100, 0.384, 155], [300, 100, 0.448, 188],
  [500, 100, 0.525, 274], [750, 100, 0.561, 430], [1000, 100, 0.577, 635], [1500, 100, 0.608, 1239],
  [2000, 100, 0.624, 2241], ['all', 100, 0.339, 1969673],
];

// Time per query in ms, per condition (same order as CONDITIONS), split the way the report's §5.2.3 does:
// [query-dependent front-end, database-dependent back-end, total]. Shazam-style: front-end = spectrogram,
// peaks, building and sampling hashes; back-end = hash matching and voting, scoring and lookup. GraFP:
// front-end = transform and model inference; back-end = FAISS search. From avg_timings_per_step in
// results/benchmark_*_500songs.json; total excludes audio loading and matches Table 3.
export const TIMING = {
  shazam: [[118.6, 337.5, 459.5],
    [58.5, 196.6, 256.8],
    [33.3, 147.5, 182.2],
    [118.2, 327.8, 449.3],
    [118.0, 317.3, 438.6],
    [118.0, 301.7, 422.8],
    [117.8, 324.8, 445.8],
    [118.0, 286.1, 407.1]],
  grafp: [[66.9, 167.3, 234.2],
    [31.3, 78.3, 109.6],
    [26.4, 55.8, 82.2],
    [65.8, 169.4, 235.2],
    [65.8, 168.3, 234.0],
    [65.8, 168.6, 234.4],
    [65.6, 167.9, 233.5],
    [65.7, 167.6, 233.3]],
};
// Real misidentifications from the same benchmark logs, per condition: [artist, song played, artist, song returned].
// Only misses that named a different artist (so never a duplicate recording), at most two per condition;
// titles lightly cleaned of remaster and live tags.
export const MISHEARD = {
  shazam: [[],
    [],
    [],
    [["Erykah Badu", "Sometimes", "Bob Dylan", "Desolation Row"],
    ["Wu-Tang Clan", "Method Man", "Dr. Dre", "Lil' Ghetto Boy"]],
    [["Liz Phair", "Never Said", "The Velvet Underground", "European Son"],
    ["Erykah Badu", "Sometimes", "Nirvana", "Endless, Nameless"]],
    [["Jimi Hendrix", "Can You See Me", "The Velvet Underground", "European Son"],
    ["JAY Z", "Friend Or Foe", "The Clash", "Revolution Rock"]],
    [["Frank Ocean", "Solo", "Jimi Hendrix", "Rainy Day, Dream Away"],
    ["Aretha Franklin", "Drown in My Own Tears", "D'Angelo", "Send It On"]],
    [["The Clash", "Lost in the Supermarket", "Wu-Tang Clan", "Method Man"],
    ["Prince", "It's Gonna Be A Beautiful Night", "Jimi Hendrix", "...And the Gods Made Love"]]],
  grafp: [[["James Brown", "Instrumental Bridge #3", "Public Enemy", "Caught, Can We Get A Witness"],
    ["Prince", "Darling Nikki", "Liz Phair", "Strange Loop"]],
    [["James Brown", "Instrumental Bridge #3", "Van Morrison", "Astral Weeks"],
    ["The Beatles", "Maxwell's Silver Hammer", "Bob Dylan", "Ballad of a Thin Man"]],
    [["James Brown", "Instrumental Bridge #3", "Public Enemy", "Rebel Without A Pause"],
    ["Ramones", "Havana Affair", "Radiohead", "Lucky"]],
    [["James Brown", "Instrumental Bridge #1", "Miles Davis", "Pharaoh's Dance"],
    ["James Brown", "Instrumental Bridge #2", "Miles Davis", "Pharaoh's Dance"]],
    [["James Brown", "Instrumental Bridge #3", "Public Enemy", "Caught, Can We Get A Witness"],
    ["Paul Simon", "Gumboots (with Boyoyo Boys)", "Michael Jackson", "Wanna Be Startin' Somethin'"]],
    [["James Brown", "Instrumental Bridge #3", "Prince", "It"],
    ["Jimi Hendrix", "Can You See Me", "Alanis Morissette", "Wake Up"]],
    [["James Brown", "Instrumental Bridge #3", "Amy Winehouse", "Rehab"],
    ["Outkast", "Drinkin' Again (Interlude)", "Patti Smith", "Birdland"]],
    [["James Brown", "Instrumental Bridge #3", "Bob Dylan", "Obviously Five Believers"],
    ["Drake", "Crew Love", "Frank Ocean", "Nikes"]]],
};
