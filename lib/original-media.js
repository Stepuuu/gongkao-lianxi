// Bank media and saved-paper media use the same restricted filenames.
export const isMediaFile = (name) =>
  typeof name === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_-]*\.webp$/.test(name);

export function validOriginalMedia(media) {
  return Boolean(media && typeof media === 'object' &&
    ['questionImages', 'solutionImages'].every((key) =>
      Array.isArray(media[key]) && media[key].length > 0 && media[key].every(isMediaFile)) &&
    (media.materialImages === undefined ||
      Array.isArray(media.materialImages) && media.materialImages.every(isMediaFile)));
}

export function copyOriginalMedia(media) {
  return {
    questionImages: [...media.questionImages],
    solutionImages: [...media.solutionImages],
    materialImages: [...(media.materialImages || [])],
  };
}
