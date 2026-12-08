console.log("complete");

// 움직임 줄이기 설정 확인
let CALM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// 한 박자 0.75초, body에 s1 ~ s12 차례로 붙이기
let beats = [0, 750, 1500, 2250, 2625, 3000, 3750, 5625, 6750, 7500, 8250, 10250];

$(".go").on("click", function () {
  for (let i = 0; i < beats.length; i++) {
    setTimeout(function () {
      $("body").addClass("s" + (i + 1));
    }, beats[i]);
  }
});

// 한번 더 누르면 바로 포스터
$(".intro").on("click", function () {
  if ($("body").hasClass("s2")) $("body").addClass("s11 s12");
});
if (CALM) $("body").addClass("s11 s12");

// 쉼표 for로 깔기, 간격 84.4 / 126.8
for (let j = -5; j <= 4; j++) {
  for (let i = -10; i <= 6; i++) {
    let x = 832.7 + i * 84.4;
    let y = 559.8 + j * 126.8;

    // 헤드셋 자리는 비우기
    let onHeadset = i >= 0 && i <= 3 && j >= 0 && j <= 1;
    let onPaper = x >= -33 && x <= 1296 && y >= -44.6 && y <= 1035.4;

    if (!onHeadset && onPaper) {
      let dx = x + 33 - 992;
      let dy = y + 44.6 - 668;
      let far = Math.sqrt(dx * dx + dy * dy);

      // 가까울수록 밝게, 멀수록 늦게
      let bright = 0.105 + 0.32 * Math.exp(-(far * far) / (2 * 340 * 340));
      let late = far / 700;

      $(".field").append('<i class="comma" style="--cx: ' + x + "; --cy: " + y + "; --a: " + bright.toFixed(3) + "; animation-delay: " + late.toFixed(2) + 's"></i>');
    }
  }
}

// 마우스 따라 이름 채색, 빛도 같이 기울어짐
$(".poster").on("mousemove", function (event) {
  let unit = $(".poster .stage").width() / 1920;
  let x = (event.pageX - $(".poster .stage").offset().left) / unit;
  let y = (event.pageY - $(".poster .stage").offset().top) / unit;

  $(".lamp-dot").attr("cx", x);
  $(".lamp-dot").attr("cy", y);
  $(".halo, .glow").css("margin-left", (x - 992) * 0.03 * unit + "px");
  $(".halo, .glow").css("margin-top", (y - 668) * 0.03 * unit + "px");

  // 헤드셋 근처에서만 파형
  let dx = x - 992;
  let dy = y - 668;
  if (Math.sqrt(dx * dx + dy * dy) < 200) $("body").addClass("is-near");
  else $("body").removeClass("is-near");
});
$(".poster").on("mouseleave", function () {
  $("body").removeClass("is-near");
  $(".lamp-dot").attr("cx", -999);
  $(".halo, .glow").css("margin-left", 0);
  $(".halo, .glow").css("margin-top", 0);
});

// 파형 3개
for (let i = 0; i < 3; i++) {
  $(".ripples").append('<i class="ripple" style="animation-delay: ' + i * 0.8 + 's"></i>');
}

// 글자 14개 0.045초씩 늦게
for (let i = 0; i < 14; i++) {
  $(".rows .ch").eq(i).css("animation-delay", i * 0.045 + "s");
}

// 글자 파도, 클래스 뗐다 붙여야 다시 함
$(".rows").on("mouseenter", function () {
  $(".rows").removeClass("is-wave");
  setTimeout(function () {
    $(".rows").addClass("is-wave");
  }, 30);
});

// 누르면 칼선 자리 랜덤으로
$(".rows").on("click", function () {
  for (let i = 0; i < 3; i++) {
    let move = Math.random() * 120 - 60;
    $(".knife").eq(i).css("transform", "translateY(" + move + "px)");
  }
});

// 티켓 누르면 한 바퀴
$(".ticket").on("click", function () {
  $(this).toggleClass("turn");
});

// 트랙
let songs = ["audio/02-x-factor.mp3", "audio/01-longing-2019.mp3", "audio/03-4-u.mp3", "audio/04-pause.mp3", "audio/05-nakano.mp3", "audio/06-www.mp3", "audio/07-pfp.mp3"];

let song = 0;
let playing = false;
let sound = $(".sound")[0];

function loadSong(n) {
  song = n;
  $(".track").removeClass("is-current").css("--p", 0);
  $(".track").eq(song).addClass("is-current");
  sound.src = songs[song];
}

// 재생 멈춤은 여기서만
function setPlaying(on) {
  playing = on;
  $(".track").removeClass("is-playing");
  $(".t-btn").attr("aria-pressed", "false");
  if (on) {
    $("body").addClass("is-playing");
    $("body").addClass("has-played");
    $(".track").eq(song).addClass("is-playing");
    $(".track").eq(song).find(".t-btn").attr("aria-pressed", "true");
    sound.play();
  } else {
    $("body").removeClass("is-playing");
    sound.pause();
  }
}

// 같은 줄 누르면 멈춤, 다른 줄은 처음부터
$(".track").on("click", function () {
  let i = $(this).index();
  if (i != song) {
    loadSong(i);
    setPlaying(true);
  } else {
    setPlaying(!playing);
  }
});

// Space
$(document).on("keydown", function (event) {
  if ($(event.target).is("button")) return;
  if (event.key == " " && $("body").hasClass("s12")) {
    event.preventDefault();
    setPlaying(!playing);
  }
});

// 진행선 0 ~ 1로 css에 넘기기
$(".sound").on("timeupdate", function () {
  if (sound.duration) $(".track.is-current").css("--p", sound.currentTime / sound.duration);
});

// 30초 끝나면 처음으로
$(".sound").on("ended", function () {
  setPlaying(false);
  sound.currentTime = 0;
});

// Track Preview hover하면 줄 다시 들어옴
let rowsMoving = false;
$(".head").on("mouseenter", function () {
  if (rowsMoving) return;
  rowsMoving = true;
  $(".tracks").addClass("is-out");
  setTimeout(function () {
    $(".tracks").removeClass("is-out");
  }, 450);
  setTimeout(function () {
    rowsMoving = false;
  }, 3000);
});

loadSong(0);
