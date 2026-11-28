import { EventEmitter } from "../../engine/events/eventEmitter.js";
import { Language } from "../../engine/language/language.js";
import { getPercent } from "../../engine/math/math.js";
import { getLanguageID } from "../enumHelpers.js";
import { LANGUAGE } from "../enums.js";

const IS_STRICT = true;

export const TextRegistry = function() {
    this.languages = [];
    this.currentLanguage = LANGUAGE._INVALID;
    this.scenarioText = new Map();
    this.systemText = new Map();

    this.events = new EventEmitter();
    this.events.register(TextRegistry.EVENT.LANGUAGE_CHANGE);

    for(let i = 0; i < LANGUAGE._COUNT; i++) {
        this.languages[i] = new Language(i);
    }
}

TextRegistry.INVALID_ID = -1;

TextRegistry.EVENT = {
    LANGUAGE_CHANGE: "LANGUAGE_CHANGE"
};



TextRegistry.prototype.load = function(languages) {
    for(const languageName in languages) {
        const { directory = "", sources = [] } = languages[languageName];
        const languageID = getLanguageID(languageName);

        if(languageID !== LANGUAGE._INVALID) {
            const language = this.languages[languageID];

            for(const source of sources) {
                language.addPath(directory, source);
            }
        }
    }
}

TextRegistry.prototype.registerScenarioText = function(text) {
    for(const { id, translations } of text) {
        const textTranslations = [];

        for(let i = 0; i < LANGUAGE._COUNT; i++) {
            textTranslations[i] = "";
        }
        
        for(const languageName in translations) {
            const languageID = getLanguageID(languageName);

            if(languageID !== TextRegistry.INVALID_ID) {
                textTranslations[languageID] = translations[languageName];
            }
        }

        this.scenarioText.set(id, textTranslations);
    }
}

TextRegistry.prototype.clearScenarioText = function() {
    this.scenarioText.clear();
}

TextRegistry.prototype.clear = function() {
    this.currentLanguage = LANGUAGE._INVALID;
    this.systemText.clear();
}

TextRegistry.prototype.exit = function() {
    this.clearScenarioText();
}

TextRegistry.prototype.selectLanguage = function(languageID) {
    if(languageID < 0 || languageID >= LANGUAGE._COUNT) {
        return;
    }

    if(this.currentLanguage === languageID) {
        return;
    }

    const language = this.languages[languageID];

    language.loadFiles((files) => {
        this.currentLanguage = languageID;
        this.systemText.clear();
        this.loadSystemText(files);
        this.events.emit(TextRegistry.EVENT.LANGUAGE_CHANGE, {});
    });
}

TextRegistry.prototype.loadSystemText = function(files) {
    for(const file of files) {
        if(file === null) {
            continue;
        }

        for(const key in file) {
            if(this.systemText.has(key)) {
                console.error(`Translation <${key}> is already set!`);
            } else {
                this.systemText.set(key, file[key]);
            }
        }
    }
}

TextRegistry.prototype.getSystemTranslation = function(key) {
    if(typeof key !== "string") {
        return "";
    }

    const translation = this.systemText.get(key);

    if(translation === undefined) {
        return key;
    }

    if(translation.length === 0 && IS_STRICT) {
        return key;
    }

    return translation;
}

TextRegistry.prototype.getScenarioTranslation = function(text_id) {
    if(this.currentLanguage < 0 || this.currentLanguage >= LANGUAGE._COUNT) {
        return "";
    }

    const translations = this.scenarioText.get(text_id);

    if(!translations) {
        return "";
    }

    return translations[this.currentLanguage];
}

TextRegistry.prototype.getMissingTags = function(template) {
    const missing = new Set();

    for(const tagID in template) {
        const tag = this.systemText.get(tagID);

        if(tag === undefined || tag.length === 0) {
            missing.add(tagID);
        }
    }

    return missing;
}

TextRegistry.prototype.getAllMissingTags = function(template, keywords = []) {
    const templateSize = Object.keys(template).length;
    const languageMissing = new Map();

    for(const language of this.languages) {
        const missing = language.getMissingTags(template);
        const percentDone = getPercent(missing.size, templateSize);
        const filtered = new Set();

        languageMissing.set(language.id, {
            "regular": missing,
            "filtered": filtered,
            "done": percentDone
        });
    }

    for(let i = 0; i < keywords.length; i++) {
        const keyword = keywords[i];

        languageMissing.forEach(({regular, filtered}) => {
            for(const tagID of regular) {
                if(tagID.includes(keyword)) {
                    filtered.add(tagID);
                }
            }
        });
    }

    return languageMissing;
}