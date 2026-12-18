import { SlippiGame } from "@slippi/slippi-js";
import { current_year } from "./year";

declare var FileReaderSync: any;
declare var self: any;

const invalidMetadata = metadata => {
  if (!metadata || !metadata.lastFrame) return true;
  if (metadata.lastFrame < 60*40) return true;
  if (!metadata.startAt?.startsWith(String(current_year))) return true;
  if (Object.keys(metadata.players).length !== 2) return true;
  if (!metadata.players[0]?.names?.netplay) return true;
  if (!metadata.players[0]?.names?.code)    return true;
  if (!metadata.players[1]?.names?.netplay) return true;
  if (!metadata.players[1]?.names?.code)    return true;
  const char_p0 = Object.keys(metadata.players[0].characters)[0];
  if (char_p0 > 26) return true;
  const char_p1 = Object.keys(metadata.players[1].characters)[0];
  if (char_p1 > 26) return true;
  return false;
};

const VALID_STAGE_IDs = [2, 3, 8, 28, 31, 32];
const invalidStats = ({ stocks, inputs }, settings) => {
  if (settings.is_teams) return true;
  if (!VALID_STAGE_IDs.includes(settings.stageId)) return true;
  if (![2, 8].includes(settings.gameMode)) return true;

  // Check if both players had 2+ stocks at the end
  const p0_deaths = stocks.filter(s => s.playerIndex === 0 && s.endFrame).length;
  const p1_deaths = stocks.filter(s => s.playerIndex === 1 && s.endFrame).length;
  if (p0_deaths <= 2 && p1_deaths <= 2) return true;

  // Check if when quitting out, both players where grounded
  const player_0_airborne = inputs[0].airborne;
  const player_1_airborne = inputs[1].airborne;
  if (!player_0_airborne && !player_1_airborne) return true;

  return false;
};

const reader = new FileReaderSync();
const processGame = file => {
  try {
    const result = reader.readAsArrayBuffer(file);
    const game = new SlippiGame(new Uint8Array(result));

    const metadata = game.getMetadata();
    if (invalidMetadata(metadata)) return null;
    const settings = game.getSettings();
    const stats = game.getStats();
    const lf = game.getLatestFrame();
    stats.inputs = [ // We add this here for retrocompability, we should do this in marahslp
      { airborne: lf?.players?.[0]?.post?.isAirborne || false },
      { airborne: lf?.players?.[1]?.post?.isAirborne || false },
    ];
    stats.settings = settings;
    stats.last_combo = stats.combos.at(-1);
    stats.combos = [];
    game.input = {};
    console.log('Processed game:', { metadata, settings, stats });
    if (invalidStats(stats, settings)) return null;

    return {
      metadata,
      stats,
    };
  } catch (e) {
    console.log('SLIPPI-JS ERROR:', e);
    return null;
  }
};

self.onmessage = async ({ data }) => {
  const file = data.file;
  const result = processGame(file);
  self.postMessage(result);
};
