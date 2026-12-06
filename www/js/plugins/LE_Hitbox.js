/*:
 * @plugindesc The Last Ember - Tile-safe hitbox helpers.
 * @author Copilot
 * @version 1.0.0
 *
 * @help
 * Shared real-time combat geometry helpers.
 * Requires LE_Core.
 */

(function() {
    window.LE = window.LE || {};
    window.LE.Hitbox = {
        tileDistance: function(x1, y1, x2, y2) {
            return Math.abs(x1 - x2) + Math.abs(y1 - y2);
        },

        canAttack: function(character, target, facing, reach) {
            if (!character || !target || target._erased) {
                return false;
            }
            var dx = target.x - character.x;
            var dy = target.y - character.y;
            var distance = this.tileDistance(character.x, character.y,
                target.x, target.y);
            if (distance > reach) {
                return false;
            }

            if (facing === 8) {
                return dy < 0 && Math.abs(dy) >= Math.abs(dx);
            }
            if (facing === 2) {
                return dy > 0 && Math.abs(dy) >= Math.abs(dx);
            }
            if (facing === 4) {
                return dx < 0 && Math.abs(dx) >= Math.abs(dy);
            }
            if (facing === 6) {
                return dx > 0 && Math.abs(dx) >= Math.abs(dy);
            }
            return false;
        },

        canReachLine: function(fromCharacter, targetCharacter, reach) {
            var x = fromCharacter.x;
            var y = fromCharacter.y;
            var tx = targetCharacter.x;
            var ty = targetCharacter.y;
            var dx = Math.abs(tx - x);
            var sx = x < tx ? 1 : -1;
            var dy = -Math.abs(ty - y);
            var sy = y < ty ? 1 : -1;
            var err = dx + dy;

            while (x !== tx || y !== ty) {
                if (this.tileDistance(fromCharacter.x, fromCharacter.y,
                        x, y) > reach) {
                    return false;
                }
                if (x !== fromCharacter.x || y !== fromCharacter.y) {
                    if (!$gameMap.isPassable(x, y, sx)) {
                        return false;
                    }
                }
                var e2 = 2 * err;
                if (e2 >= dy) {
                    err += dy;
                    x += sx;
                }
                if (e2 <= dx) {
                    err += dx;
                    y += sy;
                }
            }
            return true;
        }
    };
})();
