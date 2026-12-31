import { DEFAULT_SCENARIO_MUSIC } from "./constants.js";

export const MusicHandler = function() {
    this.customPlaylist = null;
    this.customTurnMusic = DEFAULT_SCENARIO_MUSIC;
    this.playerTurnMusic = "player_loop";
    this.otherTurnMusic = "enemy_loop";

    this.usesCustomMusic = false;
    this.state = MusicHandler.STATE.NONE;
}

MusicHandler.STATE = {
    NONE: 0,
    PLAYER_MUSIC: 1,
    OTHER_MUSIC: 2,
    CUSTOM_MUSIC: 3,
    CUSTOM_PLAYLIST: 4
};

MusicHandler.prototype.reset = function(gameContext) {
    this.customPlaylist = null;
    this.customTurnMusic = DEFAULT_SCENARIO_MUSIC;
    this.usesCustomMusic = false;
    this.state = MusicHandler.STATE.NONE;
}

MusicHandler.prototype.decideAndPlayMusic = function(gameContext) {
    const { teamManager, client } = gameContext;
    const { musicPlayer } = client;

    if(!this.usesCustomMusic) {
        if(teamManager.isClientTurn()) {
            if(this.state !== MusicHandler.STATE.PLAYER_MUSIC) {
                this.state = MusicHandler.STATE.PLAYER_MUSIC;

                musicPlayer.playTrack(this.playerTurnMusic);
            }
        } else {
            if(this.state !== MusicHandler.STATE.OTHER_MUSIC) {
                this.state = MusicHandler.STATE.OTHER_MUSIC;

                musicPlayer.playTrack(this.otherTurnMusic);
            }
        }
    } else {
        if(this.customPlaylist !== null) {
            if(this.state !== MusicHandler.STATE.CUSTOM_PLAYLIST) {
                this.state = MusicHandler.STATE.CUSTOM_PLAYLIST;
                
                musicPlayer.playPlaylist(this.customPlaylist, true);
            }
        } else {
            if(this.state !== MusicHandler.STATE.CUSTOM_MUSIC) {
                this.state = MusicHandler.STATE.CUSTOM_MUSIC;
                
                musicPlayer.playTrack(this.customTurnMusic);
            }
        }
    }
}