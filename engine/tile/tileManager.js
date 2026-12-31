import { TileAnimation } from "./tileAnimation.js";
import { TextureRegistry } from "../resources/texture/textureRegistry.js";
import { TileShape } from "./tileShape.js";
import { MAX_FORMS_PER_SHAPE, MAX_SHAPES_PER_TILE } from "../engine_constants.js";

const VISUAL_IDENTIFIER = "::";
const EMPTY_SHAPE = new TileShape(-1);

export const TileManager = function(shapeCount) {
    this.animationCount = 1;
    this.animations = [new TileAnimation(0)];
    this.activeAnimations = [];
    this.animationMap = new Map();
    this.tileShapes = [];

    this.shapeCount = shapeCount;
    this.tileForms = new Uint16Array(shapeCount * MAX_FORMS_PER_SHAPE);

    for(let i = 0; i < this.shapeCount; i++) {
        this.tileShapes[i] = new TileShape(i);
    }
}

TileManager.prototype.update = function(realTime) {
    for(let i = 0; i < this.activeAnimations.length; i++) {
        this.activeAnimations[i].update(realTime);
    }
}

TileManager.prototype.getAnimation = function(shapeID, formID) {
    if(shapeID < 0 || shapeID >= this.shapeCount) {
        return this.animations[0];
    }

    if(formID < 0 || formID >= MAX_FORMS_PER_SHAPE) {
        return this.animations[0];
    }

    return this.animations[this.tileForms[shapeID * MAX_FORMS_PER_SHAPE + formID]];
}

TileManager.prototype.updateAnimationLookupTable = function() {
    for(let i = 0; i < this.shapeCount; i++) {
        const { forms } = this.tileShapes[i];
        const index = i * MAX_FORMS_PER_SHAPE;

        for(let j = 0; j < forms.length; j++) {
            const animationID = forms[j];

            if(animationID >= 0 && animationID < this.animationCount) {
                this.tileForms[index + j] =  animationID;
            }
        }
    }
}

TileManager.prototype.getAnimationID = function(texture, name) {
    const visualName = texture + VISUAL_IDENTIFIER + name;
    const visualID = this.animationMap.get(visualName);

    if(visualID === undefined) {
        return 0;
    }

    return visualID;
}

TileManager.prototype.createTileAnimation = function(name) {
    const animationID = this.animationCount++;
    const animation = new TileAnimation(animationID);

    this.animations[animationID] = animation;
    this.animationMap.set(name, animationID);

    return animation;
}

/**
 * 
 * @param {TextureRegistry} textureRegistry 
 * @param {object} tileDefinitions 
 */
TileManager.prototype.createTileAnimations = function(textureRegistry, tileDefinitions) {
    for(const groupID in tileDefinitions) {
        const group = tileDefinitions[groupID];
        const { texture, frameTime = 1, fromRegions = [], fromPatterns = [], patterns = {}, animations = {}, ignore = false } = group;

        if(ignore) {
            continue;
        }

        const textureID = textureRegistry.getTextureID(texture);

        if(textureID === TextureRegistry.INVALID_ID) {
            continue;
        }

        textureRegistry.loadTexture(textureID);

        const textureObject = textureRegistry.getTexture(textureID);
        const textureImage = textureObject.getImage();
    
        if(fromRegions.length !== 0) {
            if(fromRegions.length === 1 && fromRegions[0] === "*") {
                for(const [regionName, regionID] of textureObject.regionMap) {
                    const region = textureObject.regions[regionID];
                    const tileAnimation = this.createTileAnimation(groupID + VISUAL_IDENTIFIER + regionName);

                    tileAnimation.pushFrame(region);
                    tileAnimation.setImage(textureImage);
                }
            } else {
                for(const regionName of fromRegions) {
                    const region = textureObject.getRegionByName(regionName);

                    if(region) {
                        const tileAnimation = this.createTileAnimation(groupID + VISUAL_IDENTIFIER + regionName);

                        tileAnimation.pushFrame(region);
                        tileAnimation.setImage(textureImage);
                    }
                }
            }
        }

        for(const patternName of fromPatterns) {
            const pattern = patterns[patternName];

            if(pattern) {
                const tileAnimation = this.createTileAnimation(groupID + VISUAL_IDENTIFIER + patternName);

                tileAnimation.pushPattern(textureObject, pattern);
                tileAnimation.setImage(textureImage);
            }
        }

        for(const animationID in animations) {
            const { frameTime = TileAnimation.DEFAULT.FRAME_TIME, frames = [] } = animations[animationID];
            const tileAnimation = this.createTileAnimation(groupID + VISUAL_IDENTIFIER + animationID);

            tileAnimation.pushAnimation(textureObject, frames, patterns);
            tileAnimation.setFrameTime(frameTime);
            tileAnimation.setImage(textureImage);
        }
    }
}

TileManager.prototype.disableAnimation = function(animationID) {
    for(let i = 0; i < this.activeAnimations.length; i++) {
        if(this.activeAnimations[i].id === animationID) {
            this.activeAnimations[i].reset();
            this.activeAnimations[i] = this.activeAnimations[this.activeAnimations.length - 1];
            this.activeAnimations.pop();
            break;
        }
    }
}

TileManager.prototype.enableAnimation = function(animationID) {
    if(animationID < 0 || animationID >= this.animationCount) {
        return;
    }

    for(let i = 0; i < this.activeAnimations.length; i++) {
        if(this.activeAnimations[i].id === animationID) {
            return;
        }
    }

    const animation = this.animations[animationID];

    if(animation.frameCount > 1) {
        this.activeAnimations.push(animation);
    }
}

TileManager.prototype.enableAllAnimations = function() {
    this.activeAnimations.length = 0;

    for(let i = 0; i < this.animations.length; i++) {
        if(this.animations[i].frameCount > 1) {
            this.activeAnimations.push(this.animations[i]);
        }
    }
}

TileManager.prototype.disableAllAnimations = function() {
    for(let i = 0; i < this.activeAnimations.length; i++) {
        this.activeAnimations[i].reset();
    }

    this.activeAnimations.length = 0;
}

TileManager.prototype.getTileShape = function(shapeID) {
    if(shapeID < 0 || shapeID >= this.tileShapes.length) {
        return EMPTY_SHAPE;
    }

    return this.tileShapes[shapeID];
}