/* ==================== 1. 기본 JS ==================== */

// Information도 마우스 따라 채색 (svg가 96, 96에서 시작)
$(".sheet-page").on("mousemove", function (event) {
  let unit = $(this).find(".stage").width() / 1920;
  let x = (event.pageX - $(this).find(".stage").offset().left) / unit;
  let y = (event.pageY - $(this).find(".stage").offset().top) / unit;
  $(".info-dot").attr("cx", x - 96);
  $(".info-dot").attr("cy", y - 96);
});
$(".sheet-page").on("mouseleave", function () {
  $(".info-dot").attr("cx", -999);
});

// 게스트 hover하면 나머지 흐리게
$(".seats li").on("mouseenter", function () {
  $(".seats li").not(this).addClass("is-dim");
});
$(".seats li").on("mouseleave", function () {
  $(".seats li").removeClass("is-dim");
});

// 게스트 카드 뒤집기
$(".seat").on("click", function () {
  $(this).toggleClass("is-open");
  $(this).attr("aria-pressed", $(this).hasClass("is-open"));
});

// 모서리 누르면 앞뒤 넘기기
let side = "front";
let busy = false;
function turn() {
  if (busy) return;
  busy = true;

  fold = 0;
  drawCorner();

  if (side == "front") side = "back";
  else side = "front";
  $(".sheet-card").toggleClass("is-back");
  $(".sheet-page").first().toggleClass("is-in");
  if (side == "back") $(".flip-corner").attr("aria-label", "앞면 보기 (포스터)");
  else $(".flip-corner").attr("aria-label", "뒷면 보기 (상세 안내)");

  // 다 넘어가면 모서리 다시 들기
  setTimeout(function () {
    copyUnder();
    busy = false;
    if (side == "back") arrive();
  }, 1200);
}
$(".flip-corner").on("click", turn);

// 모서리 hover
$(".flip-corner").on("mouseenter", function () {
  $(this).addClass("is-lift");
});
$(".flip-corner").on("mouseleave", function () {
  $(this).removeClass("is-lift");
});

// Esc
$(document).on("keydown", function (event) {
  if (event.key == "Escape" && side == "back") turn();
});

/* ==================== 2. AI 활용 작성 ==================== */
// 들린 모서리 clip-path로 자르기

let fold = 0; // 모서리에서 접는 선까지 거리 px

function topFace() {
  if (side == "front") return $(".poster").first();
  return $(".sheet-page").first();
}
function underFace() {
  if (side == "front") return $(".sheet-page").first();
  return $(".poster").first();
}

// 반대쪽 면 복사해서 모서리 안에
function copyUnder() {
  let copy = underFace().clone();
  copy.find("[id]").removeAttr("id");
  copy.addClass("is-in").attr("aria-hidden", "true").css("z-index", "auto");
  // 지도 canvas는 복사가 안돼서 그림으로
  let live = $(".map-live canvas")[0];
  if (live) copy.find(".map-live").replaceWith('<img class="map-still" alt="" src="' + live.toDataURL("image/png") + '" />');
  $(".flap-face").empty().append(copy);
}

// 접는 선 기준으로 한쪽만 남기기
function half(c, cornerSide) {
  let W = window.innerWidth;
  let H = window.innerHeight;
  let pts = [[0, 0], [W, 0], [W, H], [0, H]];
  let sign = -1;
  if (cornerSide) sign = 1;
  let out = [];
  for (let i = 0; i < 4; i++) {
    let a = pts[i];
    let b = pts[(i + 1) % 4];
    let fa = (a[0] - a[1] - c) * sign;
    let fb = (b[0] - b[1] - c) * sign;
    if (fa >= 0) out.push(a);
    if (fa >= 0 !== fb >= 0) {
      let t = fa / (fa - fb);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}

function points(pts) {
  let list = [];
  for (let i = 0; i < pts.length; i++) list.push(pts[i][0].toFixed(1) + "," + pts[i][1].toFixed(1));
  return list.join(" ");
}

function clip(pts) {
  if (pts.length == 0) return "polygon(0 0)";
  let list = [];
  for (let i = 0; i < pts.length; i++) list.push(pts[i][0].toFixed(1) + "px " + pts[i][1].toFixed(1) + "px");
  return "polygon(" + list.join(",") + ")";
}

function drawCorner() {
  let W = window.innerWidth;
  let c = W - fold;
  let kept = half(c, false);
  let flap = half(c, true);
  let shade = [];
  for (let i = 0; i < flap.length; i++) {
    flap[i] = [flap[i][1] + c, flap[i][0] - c]; // 접는 선 너머로 뒤집기
    shade.push([flap[i][0] - 6, flap[i][1] + 9]);
  }
  if (fold > 0.5) topFace().css("clip-path", clip(kept));
  else topFace().css("clip-path", "none");
  $(".flap").css("clip-path", clip(flap));
  $(".flap-face").css("transform", "matrix(0, -1, 1, 0, " + c + ", " + (W - c) + ")");
  $(".flap-shade polygon").attr("points", points(shade));
  $(".flap-light polygon").attr("points", points(flap));
  $(".flap-light .grad").attr({ x1: W - fold / 2, y1: fold / 2, x2: c, y2: fold });
}

// 6초마다 살짝 숨쉬기
function restFold(now) {
  let vh = window.innerHeight / 100;
  if ($(".flip-corner").hasClass("is-lift")) return 21 * vh;
  return 10.5 * vh + 2.5 * vh * (0.5 - 0.5 * Math.cos((now / 6000) * Math.PI * 2));
}

function cornerFrame(now) {
  if (!busy) {
    fold += (restFold(now) - fold) * 0.12;
    drawCorner();
  }
  requestAnimationFrame(cornerFrame);
}

// 지도 MapLibre, 2 · 6호선 색 그대로
// geojson은 OpenStreetMap에서 받아둔 것
let VENUE = [126.9148, 37.5485];
let STATION = [126.9136561, 37.5493558];
let EXIT7 = [126.913624, 37.5487711];
let BEND = [126.91422, 37.54866];
let NAME = ["coalesce", ["get", "name:ko"], ["get", "name"]];
// 지도 색도 포스터 색으로
let INK = "#e7eee9";
let PAPER = "#030906";
let RED = "#fe5e42";
let LINE = ["match", ["get", "line"], "2", "#00a84d", "6", "#cd7c2f", "#8c877f"];
let VIEW = { center: [126.91444, 37.54927], zoom: 16.62, pitch: 46, bearing: -17 };
// 지도 칸 크기가 달라도 같은 범위가 보이게 (칸 너비 648 기준)
function fit(zoom) {
  return zoom + Math.log2($("#place-map").width() / 648);
}
let LANDMARK_HEIGHT = ["match", ["get", "name"], "메세나폴리스 101동", 120, "메세나폴리스 102동", 135, "메세나폴리스 103동", 120, "메세나폴리스", 24, "성산중학교", 14, 18];

let map = new maplibregl.Map({
  container: "place-map",
  style: {
    version: 8,
    glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
    sources: {
      omt: { type: "vector", url: "https://tiles.openfreemap.org/planet" },
      subway: { type: "geojson", data: "data/subway-hapjeong.geojson" },
      landmarks: { type: "geojson", data: "data/landmarks-hapjeong.geojson" },
      walk: { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: [EXIT7, BEND, VENUE] } } },
    },
    layers: [
      { id: "bg", type: "background", paint: { "background-color": "#07120e" } },
      { id: "green", type: "fill", source: "omt", "source-layer": "landcover", paint: { "fill-color": "#0a1a14" } },
      { id: "water", type: "fill", source: "omt", "source-layer": "water", paint: { "fill-color": "#0b2420" } },
      {
        id: "road-minor", type: "line", source: "omt", "source-layer": "transportation",
        filter: ["in", ["get", "class"], ["literal", ["minor", "service", "path", "track"]]],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#13271f", "line-width": ["interpolate", ["exponential", 1.6], ["zoom"], 14, 1, 18, 9] },
      },
      {
        id: "road-major", type: "line", source: "omt", "source-layer": "transportation",
        filter: ["in", ["get", "class"], ["literal", ["primary", "secondary", "tertiary", "trunk", "motorway"]]],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#1d3a2f", "line-width": ["interpolate", ["exponential", 1.6], ["zoom"], 14, 3, 18, 30] },
      },
      {
        id: "buildings", type: "fill-extrusion", source: "omt", "source-layer": "building",
        paint: {
          "fill-extrusion-color": ["interpolate", ["linear"], ["coalesce", ["get", "render_height"], 6], 0, "#10241c", 30, "#17352a", 80, "#21503f"],
          "fill-extrusion-height": ["coalesce", ["get", "render_height"], 6],
          "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
          "fill-extrusion-opacity": 0.92,
        },
      },
      {
        id: "landmarks", type: "fill-extrusion", source: "landmarks",
        filter: ["in", "메세나폴리스", ["get", "name"]],
        paint: { "fill-extrusion-color": "#3dcd9c", "fill-extrusion-height": LANDMARK_HEIGHT, "fill-extrusion-opacity": 0.8 },
      },
      { id: "subway-casing", type: "line", source: "subway", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": PAPER, "line-width": 9 } },
      { id: "subway", type: "line", source: "subway", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": LINE, "line-width": 5 } },
      { id: "walk", type: "line", source: "walk", layout: { "line-cap": "round" }, paint: { "line-color": RED, "line-width": 4, "line-dasharray": [0, 2, 2] } },
      {
        id: "road-name", type: "symbol", source: "omt", "source-layer": "transportation_name",
        filter: ["in", ["get", "class"], ["literal", ["primary", "secondary", "tertiary", "trunk"]]],
        layout: { "symbol-placement": "line", "text-field": NAME, "text-font": ["Noto Sans Bold"], "text-size": 13, "text-letter-spacing": 0.05 },
        paint: { "text-color": INK, "text-halo-color": PAPER, "text-halo-width": 2 },
      },
      {
        id: "landmark-name", type: "symbol", source: "landmarks",
        filter: ["in", ["get", "name"], ["literal", ["메세나폴리스", "성산중학교"]]],
        layout: { "text-field": ["get", "name"], "text-font": ["Noto Sans Bold"], "text-size": 13 },
        paint: { "text-color": INK, "text-halo-color": PAPER, "text-halo-width": 2.5 },
      },
      {
        id: "fire-station", type: "symbol", source: "omt", "source-layer": "poi",
        filter: ["in", "119", ["coalesce", ["get", "name:ko"], ["get", "name"], ""]],
        layout: { "text-field": NAME, "text-font": ["Noto Sans Bold"], "text-size": 12, "text-anchor": "top", "text-offset": [0, 0.7] },
        paint: { "text-color": INK, "text-halo-color": PAPER, "text-halo-width": 2.5 },
      },
    ],
  },
  center: VIEW.center,
  zoom: fit(VIEW.zoom),
  pitch: VIEW.pitch,
  bearing: VIEW.bearing,
  attributionControl: false,
  interactive: false,
  preserveDrawingBuffer: true, // 들린 모서리에 지도 그림 복사하려고
  localIdeographFontFamily: "'Wanted Sans', sans-serif",
});

function marker(html, at, anchor) {
  let $el = $(html);
  new maplibregl.Marker({ element: $el[0], anchor: anchor || "center" }).setLngLat(at).addTo(map);
  return $el;
}

marker('<div class="map-station"><i class="l2">2</i><i class="l6">6</i><b>합정역</b></div>', STATION, "bottom");

// 출구 번호 0.04초씩 늦게
let shown = false;
$.getJSON("data/exits-hapjeong.geojson", function (data) {
  data.features.sort(function (a, b) {
    return a.properties.ref - b.properties.ref;
  });
  for (let i = 0; i < data.features.length; i++) {
    let ref = data.features[i].properties.ref;
    let main = "";
    if (ref == "7") main = " is-main";
    let $exit = marker('<div class="map-exit' + main + '">' + ref + "</div>", data.features[i].geometry.coordinates);
    $exit.css("transition-delay", i * 40 + "ms");
  }
  if (shown) $(".map-exit").addClass("is-on");
});

// 걷는 길 중간, 선 아래쪽에
new maplibregl.Marker({ element: $('<div class="map-walk">7번 출구에서 도보 3분</div>')[0], anchor: "top-right", offset: [-4, 10] }).setLngLat(BEND).addTo(map);

let $pin = marker(
  '<div class="map-pin"><span class="ring"></span>' +
    '<svg viewBox="0 0 24 32" aria-hidden="true"><path d="M12 31C12 31 2 19 2 11.5a10 10 0 0 1 20 0C22 19 12 31 12 31z" /><circle cx="12" cy="11.5" r="4" /></svg>' +
    '<b>교집합</b><span class="tip">독막로 14 상록수빌딩 지하 1층</span></div>',
  VENUE,
  "bottom"
);

// 핀 hover하면 주소
$pin.on("mouseenter", function () {
  $(this).addClass("is-open");
});
$pin.on("mouseleave", function () {
  $(this).removeClass("is-open");
});

map.on("load", function () {
  $(".map").first().addClass("is-live");
});

// 창 크기 바뀌면 다시 맞추기
$(window).on("resize", function () {
  map.resize();
  map.jumpTo({ center: VIEW.center, zoom: fit(VIEW.zoom), pitch: VIEW.pitch, bearing: VIEW.bearing });
});

// 지도는 처음 한번만 날아 들어옴
function arrive() {
  if (shown) return;
  shown = true;
  $(".map").first().addClass("is-shown");
  $(".map-exit").addClass("is-on");
  if (CALM) return;
  map.jumpTo({ center: STATION, zoom: fit(14.9), pitch: 0, bearing: 12 });
  map.flyTo({ center: VIEW.center, zoom: fit(VIEW.zoom), pitch: VIEW.pitch, bearing: VIEW.bearing, duration: 2600, curve: 1.15, essential: true });
}

copyUnder();
requestAnimationFrame(cornerFrame);
