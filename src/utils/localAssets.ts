const imageModules = import.meta.glob<string>('../assets/images/*.jpg', {
  eager: true,
  import: 'default',
});

function findLocalImage(filename: string): string | null {
  const entry = Object.entries(imageModules).find(([filePath]) =>
    filePath.endsWith(`/${filename}`),
  );
  return entry ? entry[1] : null;
}

export const DOJO_BACKDROP_URL = findLocalImage('dojo_scroll_backdrop_1796425681645.jpg');
export const FIRE_EMBLEM_URL = findLocalImage('emblem_fire_katon_1796425681874.jpg');
export const LIGHTNING_EMBLEM_URL = findLocalImage('emblem_lightning_raiton_1796425682855.jpg');
