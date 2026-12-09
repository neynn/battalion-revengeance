//MIN_4 = 16 types; MIN_8 = 48 types;
const MAX_VALUES = 48;

/**
 * 0: Isolated
 * 1: Only West
 * 2: Only East
 * 3: Both
 * @param {*} tileX 
 * @param {*} tileY 
 * @param {*} onCheck 
 * @returns 
 */
export const autotile_min_2_horizontal = function(tileX, tileY, onCheck) {
    let total = 0b00000000;

    total |= onCheck(tileX - 1, tileY) << 0;
    total |= onCheck(tileX + 1, tileY) << 1;

    return total;
}

/**
 * 0: Isolated
 * 1: Only North
 * 2: Only South
 * 3: Both
 * @param {*} tileX 
 * @param {*} tileY 
 * @param {*} onCheck 
 * @returns 
 */
export const autotile_min_2_vertical = function(tileX, tileY, onCheck) {
    let total = 0b00000000;

    total |= onCheck(tileX, tileY - 1) << 0;
    total |= onCheck(tileX, tileY + 1) << 1;

    return total;
}

const SHIFTSET_4 = {
    NORTH: 0,
    WEST: 1,
    EAST: 2,
    SOUTH: 3
};

export const autotile_min_4 = function(tileX, tileY, onCheck) {
    const { NORTH, WEST, EAST, SOUTH } = SHIFTSET_4;
    const north = onCheck(tileX, tileY - 1);
    const west = onCheck(tileX - 1, tileY);
    const east = onCheck(tileX + 1, tileY);
    const south = onCheck(tileX, tileY + 1);

    let total = 0b00000000;

    total |= north << NORTH;
    total |= west << WEST;
    total |= east << EAST;
    total |= south << SOUTH;

    return total;
}

const SHIFTSET_8 = {
    NORTH_WEST: 0,
    NORTH: 1,
    NORTH_EAST: 2,
    WEST: 3,
    EAST: 4,
    SOUTH_WEST: 5,
    SOUTH: 6,
    SOUTH_EAST: 7
};

const INDEX_TABLE_8 = {"2": 1, "8": 2, "10": 3, "11": 4, "16": 5, "18": 6, "22": 7, "24": 8, "26": 9, "27": 10, "30": 11, "31": 12, "64": 13, "66": 14, "72": 15, "74": 16, "75": 17, "80": 18, "82": 19, "86": 20, "88": 21, "90": 22, "91": 23, "94": 24, "95": 25, "104": 26, "106": 27, "107": 28, "120": 29, "122": 30, "123": 31, "126": 32, "127": 33, "208": 34, "210": 35, "214": 36, "216": 37, "218": 38, "219": 39, "222": 40, "223": 41, "248": 42, "250": 43, "251": 44, "254": 45, "255": 46, "0": 47};

/**
 * 
 * @param {*} tileX 
 * @param {*} tileY 
 * @param {*} onCheck 
 * @returns {number}
 */
export const autotile_min_8 = function(tileX, tileY, onCheck) {
    const { NORTH_WEST, NORTH, NORTH_EAST, WEST, EAST, SOUTH_WEST, SOUTH, SOUTH_EAST } = SHIFTSET_8;
    const north = onCheck(tileX, tileY - 1);
    const west = onCheck(tileX - 1, tileY);
    const east = onCheck(tileX + 1, tileY);
    const south = onCheck(tileX, tileY + 1);

    let total = 0b00000000;

    total |= north << NORTH;
    total |= west << WEST;
    total |= east << EAST;
    total |= south << SOUTH;

    if(north) {
        if(west) {
            total |= onCheck(tileX - 1, tileY - 1) << NORTH_WEST;
        }

        if(east) {
            total |= onCheck(tileX + 1, tileY - 1) << NORTH_EAST;
        }
    }

    if(south) {
        if(west) {
            total |= onCheck(tileX - 1, tileY + 1) << SOUTH_WEST;
        }

        if(east) {
            total |= onCheck(tileX + 1, tileY + 1) << SOUTH_EAST;
        }
    }

    return INDEX_TABLE_8[total];
}

export const autotile_by_value = function(type, tileX, tileY, onCheck) {
    switch(type) {
        case Autotiler.TYPE.MIN_4: return autotile_min_4(tileX, tileY, onCheck);
        case Autotiler.TYPE.MIN_8: return autotile_min_8(tileX, tileY, onCheck);
        case Autotiler.TYPE.MIN_2_HORIZONTAL: return autotile_min_2_horizontal(tileX, tileY, onCheck);
        case Autotiler.TYPE.MIN_2_VERTICAL: return autotile_min_2_vertical(tileX, tileY, onCheck);
        default: return 0;
    }
}

export const Autotiler = function(id, defaultValue) {
    this.id = id;
    this.defaultValue = defaultValue;
    this.type = Autotiler.TYPE.NONE;
    this.tags = 0;
    this.values = new Uint16Array(MAX_VALUES);
}

Autotiler.TYPE = {
    NONE: 0,
    MIN_4: 1,
    MIN_8: 2,
    MIN_2_HORIZONTAL: 3,
    MIN_2_VERTICAL: 4,
    _COUNT: 5
};

Autotiler.RESPONSE = {
    INVALID: 0,
    VALID: 1
};

Autotiler.prototype.setType = function(typeID) {
    if(typeID < 0 || typeID >= Autotiler.TYPE._COUNT) {
        console.warn(`Autotiler type ${typeID} does not exist!`);
        return;
    }

    this.type = typeID;
}

Autotiler.prototype.setTags = function(tags) {
    this.tags = tags;
}

Autotiler.prototype.setValue = function(index, value) {
    if(index < 0 || index >= MAX_VALUES) {
        return;
    }

    if(value < 0 || value > 0xffff) {
        return;
    }

    this.values[index] = value;
}

Autotiler.prototype.getValue = function(index) {
    if(index < 0 || index >= MAX_VALUES) {
        return this.defaultValue;
    }

    return this.values[index];
}

Autotiler.prototype.doTagsMatch = function(tags) {
    return (this.tags & tags) !== 0;
}

Autotiler.prototype.run = function(tileX, tileY, onCheck) {
    if(tileX === undefined || tileY === undefined || !onCheck) {
        return this.defaultValue;
    }

    switch(this.type) {
        case Autotiler.TYPE.MIN_4: {
            const tableIndex = autotile_min_4(tileX, tileY, onCheck);
            const tileID = this.getValue(tableIndex);

            return tileID;
        }
        case Autotiler.TYPE.MIN_8: {
            const tableIndex = autotile_min_8(tileX, tileY, onCheck);
            const tileID = this.getValue(tableIndex);

            return tileID;
        }
        case Autotiler.TYPE.MIN_2_HORIZONTAL: {
            const tableIndex = autotile_min_2_horizontal(tileX, tileY, onCheck);
            const tileID = this.getValue(tableIndex);

            return tileID;
        }
        case Autotiler.TYPE.MIN_2_VERTICAL: {
            const tableIndex = autotile_min_2_vertical(tileX, tileY, onCheck);
            const tileID = this.getValue(tableIndex);

            return tileID;
        } 
        default: {            
            return this.defaultValue;
        }
    }
}