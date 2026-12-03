const root = "/paper-art-assets";

export const paperArtAccessories = [
  {
    id: "mini-treasure-chest",
    kind: "accessory",
    category: "accessory",
    name: "迷你寶箱",
    image: root + "/mini-treasure-chest.webp",
    mesh: root + "/mini-treasure-chest.mesh.json",
    initialWidth: 0.074,
    fixedSize: true
  }
] as const;
