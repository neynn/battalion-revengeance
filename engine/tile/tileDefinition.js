export const TileDefinition = function(id) {
    this.id = id;
    this.autotiler = -1;
    this.variants = [id];
}

TileDefinition.prototype.getRandomVariant = function() {
    return this.variants[Math.floor(Math.random() * this.variants.length)];
}

TileDefinition.prototype.addPermutation = function(id) {
    if(!this.variants.includes(id)) {
        this.variants.push(id);
    }
}
