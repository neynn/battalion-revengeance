import { SimulationComponent } from "../../../engine/world/event/simulationComponent.js";
import { EntitySpawnVTable } from "../../action/types/entitySpawn.js";

export const SpawnComponent = function({ entity }) {
    SimulationComponent.call(this);

    this.snapshot = entity;
}

SpawnComponent.prototype = Object.create(SimulationComponent.prototype);
SpawnComponent.prototype.constructor = SpawnComponent;

SpawnComponent.prototype.createIntent = function(gameContext) {
    const actionIntent = EntitySpawnVTable.createIntent(this.snapshot);

    return actionIntent;
}