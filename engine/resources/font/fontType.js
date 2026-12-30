export const FontType = function(id, path) {
    this.id = id;
    this.path = path;
    this.fontFace = new FontFace(this.id, `url(${this.path})`);
    this.state = FontType.STATE.NOT_LOADED;
}

FontType.STATE = {
    NOT_LOADED: 0,
    LOADING: 1,
    LOADED: 2
};

FontType.prototype.load = function() {
    if(this.state !== FontType.STATE.NOT_LOADED) {
        return Promise.resolve(this.state);
    }

    this.state = FontType.STATE.LOADING;

    return this.fontFace.load()
    .then(() => {
        document.fonts.add(this.fontFace);

        this.state = FontType.STATE.LOADED;

        return this.state;
    })
    .catch(() => {
        this.state = FontType.STATE.NOT_LOADED;

        return this.state;
    });
}