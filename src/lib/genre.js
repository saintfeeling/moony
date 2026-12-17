// Which prop Momo holds for a Roblox game genre.
export const propFor = (genre = "") => {
  const g = String(genre).toLowerCase();
  return [["shoot", "blaster"], ["action", "sword"], ["rpg", "sword"], ["fight", "sword"], ["adventure", "sword"], ["simul", "rod"], ["sport", "ball"], ["racing", "ball"], ["obby", "flag"], ["platform", "flag"], ["horror", "flashlight"], ["survival", "flashlight"], ["party", "balloon"], ["casual", "balloon"], ["strategy", "hammer"], ["tycoon", "hammer"], ["roleplay", "heart"], ["social", "heart"], ["avatar", "heart"]].find(([k]) => g.includes(k))?.[1] || null;
};
