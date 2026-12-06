/*:
 * @plugindesc The Last Ember - Android touch controls.
 * @author Copilot
 * @version 1.0.0
 * @help
 * Displays a touch D-pad and action buttons on Android during map scenes.
 * Requires LE_Core.
 */
(function() {
    var userAgent = navigator.userAgent || '';
    var platform = navigator.userAgentData ?
        navigator.userAgentData.platform : '';
    var isAndroid = /android/i.test(userAgent) ||
        String(platform).toLowerCase() === 'android';

    window.LE = window.LE || {};
    window.LE.MobileControls = {isAndroid: isAndroid, container: null};
    if (!isAndroid) {
        return;
    }
    if (!window.LE.Core || !document.body) {
        throw new Error('LE_MobileControls requires LE_Core and document.body');
    }

    var container = document.createElement('div');
    container.id = 'le-mobile-controls';
    container.setAttribute('role', 'group');
    container.setAttribute('aria-label', 'Touch controls');
    container.setAttribute('aria-hidden', 'true');
    container.innerHTML =
        '<div class="le-control-cluster le-dpad" role="group" ' +
            'aria-label="Movement arrows">' +
            '<button class="le-touch-button le-arrow-button le-arrow-up" ' +
                'type="button" data-key="le_up" aria-label="Move up" ' +
                'aria-pressed="false"><span>↑</span><small>UP</small></button>' +
            '<button class="le-touch-button le-arrow-button le-arrow-left" ' +
                'type="button" data-key="le_left" aria-label="Move left" ' +
                'aria-pressed="false"><span>←</span><small>LEFT</small></button>' +
            '<button class="le-touch-button le-arrow-button le-arrow-right" ' +
                'type="button" data-key="le_right" aria-label="Move right" ' +
                'aria-pressed="false"><span>→</span><small>RIGHT</small></button>' +
            '<button class="le-touch-button le-arrow-button le-arrow-down" ' +
                'type="button" data-key="le_down" aria-label="Move down" ' +
                'aria-pressed="false"><span>↓</span><small>DOWN</small></button>' +
        '</div>' +
        '<div class="le-control-cluster le-actions" role="group" ' +
            'aria-label="Combat and game actions">' +
            '<button class="le-touch-button le-skill-button" type="button" ' +
                'data-key="le_skill1" aria-label="Skill 1" ' +
                'aria-pressed="false"><span>1</span><small>SKILL</small></button>' +
            '<button class="le-touch-button le-skill-button" type="button" ' +
                'data-key="le_skill2" aria-label="Skill 2" ' +
                'aria-pressed="false"><span>2</span><small>SKILL</small></button>' +
            '<button class="le-touch-button le-skill-button" type="button" ' +
                'data-key="le_skill3" aria-label="Skill 3" ' +
                'aria-pressed="false"><span>3</span><small>SKILL</small></button>' +
            '<button class="le-touch-button le-action-button le-dodge-button" ' +
                'type="button" data-key="le_dodge" aria-label="Dodge" ' +
                'aria-pressed="false"><span>DODGE</span><small>SPACE</small></button>' +
            '<button class="le-touch-button le-action-button le-attack-button" ' +
                'type="button" data-key="le_attack" aria-label="Attack" ' +
                'aria-pressed="false"><span>ATTACK</span><small>J</small></button>' +
            '<button class="le-touch-button le-action-button le-heavy-button" ' +
                'type="button" data-key="le_heavy" aria-label="Heavy attack" ' +
                'aria-pressed="false"><span>HEAVY</span><small>K</small></button>' +
            '<button class="le-touch-button le-action-button le-talk-button" ' +
                'type="button" data-key="le_interact" aria-label="Talk or interact" ' +
                'aria-pressed="false"><span>TALK</span><small>E</small></button>' +
            '<button class="le-touch-button le-action-button le-menu-button" ' +
                'type="button" data-key="le_inventory" aria-label="Open menu" ' +
                'aria-pressed="false"><span>MENU</span><small>I</small></button>' +
        '</div>';
    document.body.appendChild(container);
    window.LE.MobileControls.container = container;

    var buttons = container.querySelectorAll('[data-key]');

    function releasePointer(button, event) {
        if (!button._lePointers[event.pointerId]) {
            return;
        }
        delete button._lePointers[event.pointerId];
        for (var pointerId in button._lePointers) {
            if (Object.prototype.hasOwnProperty.call(
                    button._lePointers, pointerId)) {
                return;
            }
        }
        window.LE.Core.setVirtualKey(button.getAttribute('data-key'), false);
        button.classList.remove('is-pressed');
        button.setAttribute('aria-pressed', 'false');
    }

    for (var i = 0; i < buttons.length; i++) {
        (function(button) {
            button._lePointers = {};
            button.addEventListener('pointerdown', function(event) {
                if (event.pointerType === 'mouse' && event.button !== 0) {
                    return;
                }
                event.preventDefault();
                if (button._lePointers[event.pointerId]) {
                    return;
                }
                button._lePointers[event.pointerId] = true;
                window.LE.Core.setVirtualKey(
                    button.getAttribute('data-key'), true
                );
                button.classList.add('is-pressed');
                button.setAttribute('aria-pressed', 'true');
                if (button.setPointerCapture) {
                    button.setPointerCapture(event.pointerId);
                }
            });
            button.addEventListener('pointerup', function(event) {
                event.preventDefault();
                releasePointer(button, event);
            });
            button.addEventListener('pointercancel', function(event) {
                releasePointer(button, event);
            });
            button.addEventListener('lostpointercapture', function(event) {
                releasePointer(button, event);
            });
            button.addEventListener('contextmenu', function(event) {
                event.preventDefault();
            });
        })(buttons[i]);
    }

    function releaseAll() {
        window.LE.Core.releaseVirtualKeys();
        for (var i = 0; i < buttons.length; i++) {
            buttons[i]._lePointers = {};
            buttons[i].classList.remove('is-pressed');
            buttons[i].setAttribute('aria-pressed', 'false');
        }
    }

    function updateVisibility() {
        var visible = SceneManager._scene instanceof Scene_Map;
        var isVisible = container.classList.contains('is-visible');
        if (visible !== isVisible) {
            container.classList.toggle('is-visible', visible);
            container.setAttribute('aria-hidden', visible ? 'false' : 'true');
            if (!visible) {
                releaseAll();
            }
        }
    }

    var _SceneManager_updateScene = SceneManager.updateScene;
    SceneManager.updateScene = function() {
        _SceneManager_updateScene.call(this);
        updateVisibility();
    };

    window.addEventListener('blur', releaseAll);
    document.addEventListener('visibilitychange', function() {
        if (document.hidden) {
            releaseAll();
        }
    });
})();
