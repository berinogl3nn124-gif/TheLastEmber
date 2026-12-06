/*:
 * @plugindesc The Last Ember - Mining and woodcutting resource nodes.
 * @author Copilot
 * @version 1.0.0
 * @help
 * Add <LEGather:Iron Ore=2;Copper Ore=1> to a map event note and add
 * LE.Gathering.harvest(this._eventId); to its action-button event page.
 * Harvested nodes persist in the save file.
 * Requires LE_Core.
 */
(function() {
    window.LE = window.LE || {};

    function getYields(gameEvent) {
        var eventData = gameEvent && gameEvent.event();
        var match = eventData && eventData.note &&
            eventData.note.match(/<LEGather:([^>]+)>/i);
        if (!match) {
            return null;
        }

        var yields = {};
        var entries = match[1].split(';');
        for (var i = 0; i < entries.length; i++) {
            var pair = entries[i].split('=');
            var name = pair[0].replace(/^\s+|\s+$/g, '');
            var count = Number(pair[1]);
            if (!name || !isFinite(count) || count < 1) {
                throw new Error('Invalid gathering yield on event ' +
                    eventData.name);
            }
            yields[name] = Math.floor(count);
        }
        return yields;
    }

    window.LE.Gathering = {
        harvest: function(eventId) {
            var gameEvent = $gameMap.event(eventId);
            var yields = getYields(gameEvent);
            if (!yields) {
                throw new Error('Event is not a resource node: ' + eventId);
            }

            var save = LE.Core.ensureSaveData();
            var key = $gameMap.mapId() + ':' + eventId;
            if (save.gatheringNodes[key]) {
                gameEvent.setOpacity(110);
                $gameMessage.add('This resource node has been exhausted.');
                return false;
            }

            var collected = [];
            for (var material in yields) {
                if (Object.prototype.hasOwnProperty.call(yields, material)) {
                    save.inventory[material] =
                        (save.inventory[material] || 0) + yields[material];
                    collected.push(material + ' x' + yields[material]);
                }
            }
            save.gatheringNodes[key] = true;
            gameEvent.setOpacity(110);
            gameEvent.requestAnimation(
                gameEvent.event().name.indexOf('Tree') >= 0 ? 6 : 86
            );
            AudioManager.playSe({
                name: gameEvent.event().name.indexOf('Tree') >= 0 ?
                    'Slash3' : 'Hammer',
                pan: 0,
                pitch: 100,
                volume: 90
            });
            $gameMessage.add('Gathered: ' + collected.join(', ') + '.');
            return true;
        },

        refreshMap: function() {
            var events = $gameMap.events();
            var save = LE.Core.ensureSaveData();
            for (var i = 0; i < events.length; i++) {
                if (getYields(events[i]) &&
                        save.gatheringNodes[
                            $gameMap.mapId() + ':' + events[i].eventId()
                        ]) {
                    events[i].setOpacity(110);
                }
            }
        }
    };

    var _Game_Map_setup = Game_Map.prototype.setup;
    Game_Map.prototype.setup = function(mapId) {
        _Game_Map_setup.call(this, mapId);
        LE.Gathering.refreshMap();
    };
})();
