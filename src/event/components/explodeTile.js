import { SimulationComponent } from "../../../engine/world/event/simulationComponent.js";
import { ExplodeTileVTable } from "../../action/types/explodeTile.js";

export const ExplodeTileComponent = function({ tileX, tileY }) {
    SimulationComponent.call(this);

    this.tileX = tileX;
    this.tileY = tileY;
}

ExplodeTileComponent.prototype = Object.create(SimulationComponent.prototype);
ExplodeTileComponent.prototype.constructor = ExplodeTileComponent;

ExplodeTileComponent.prototype.createIntent = function(gameContext) {
    const actionIntent = ExplodeTileVTable.createIntent(this.tileX, this.tileY);

    return actionIntent;
}