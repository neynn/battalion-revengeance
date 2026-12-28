import { SimulationComponent } from "../../../engine/world/event/simulationComponent.js";
import { ExplodeTileVTable } from "../../action/types/explodeTile.js";

export const ExplodeTileComponent = function({ tileX, tileY, result }) {
    SimulationComponent.call(this);

    this.tileX = tileX;
    this.tileY = tileY;
    this.result = result;
}

ExplodeTileComponent.prototype = Object.create(SimulationComponent.prototype);
ExplodeTileComponent.prototype.constructor = ExplodeTileComponent;

ExplodeTileComponent.prototype.createIntent = function(gameContext) {
    const actionIntent = ExplodeTileVTable.createIntent(this.tileX, this.tileY, this.result);

    return actionIntent;
}