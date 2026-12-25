const GONE =
  /private video|video (is )?unavailable|no longer available|has been (removed|deleted|terminated)|removed by|does not exist|HTTP Error (404|410)/i;
// The video is there, but not for us or not now.
const HIDDEN = /try again|rate.?limit|your (country|location)|geo.?restrict/i;

/** Whether an error of yt-dlp says that the site has deleted the video. */
export const isGone = (error: string): boolean =>
  GONE.test(error) && !HIDDEN.test(error);
