/* Rooftop Rumble — input: one keyboard state shared by the fighters,
   plus the on-screen buttons for mouse play. A press is consumed once
   by the fighter logic each frame, so a held key never auto-fires. */

var Input = {
  down: {},
  pressed: {},

  /** True while the physical key (or button) is held. */
  isDown: function (code) {
    return !!this.down[code];
  },

  /** True once for a fresh press; the caller consumes it by reading it. */
  wasPressed: function (code) {
    if (this.pressed[code]) {
      this.pressed[code] = false;
      return true;
    }
    return false;
  },

  /** Mark a code down and, on the fresh edge, as pressed. */
  press: function (code) {
    if (!this.down[code]) this.pressed[code] = true;
    this.down[code] = true;
  },

  /** Mark a code released. */
  release: function (code) {
    this.down[code] = false;
  }
};

/** The keys the game listens to (arrows and space must not scroll the page). */
var GAME_KEYS = [
  'KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyF', 'KeyG',
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Comma', 'Period',
  'Enter', 'KeyR', 'Space'
];

function bindKeyboard() {
  window.addEventListener('keydown', function (e) {
    if (GAME_KEYS.indexOf(e.code) !== -1) e.preventDefault();
    if (e.repeat) return;
    Input.press(e.code);
    if (e.code === 'Enter') window.RR && window.RR.onStartKey && window.RR.onStartKey();
    if (e.code === 'KeyR') window.RR && window.RR.onRestartKey && window.RR.onRestartKey();
  });
  window.addEventListener('keyup', function (e) {
    Input.release(e.code);
  });
  window.addEventListener('blur', function () {
    var code;
    for (code in Input.down) Input.down[code] = false;
  });
}

/** Wire the four on-screen buttons to the same press/release state. */
function bindPadButtons() {
  var buttons = document.querySelectorAll('#pad button');
  var map = { p1jab: 'KeyF', p1heavy: 'KeyG', p2jab: 'Comma', p2heavy: 'Period' };
  var i, btn;
  for (i = 0; i < buttons.length; i++) {
    btn = buttons[i];
    (function (code) {
      btn.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        Input.press(code);
      });
      btn.addEventListener('pointerup', function () { Input.release(code); });
      btn.addEventListener('pointerleave', function () { Input.release(code); });
    })(map[btn.getAttribute('data-act')]);
  }
}

/** Start listening; called once at boot. */
function initInput() {
  bindKeyboard();
  bindPadButtons();
}
