// Use the window's dimensions - if the window is resize, you gotta reload
const width = 1280;
let height = 0;
// If the camera is being streamed or not
let streaming = false;
// Piano constants
const pianoKeys = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0];
const keys = 24;
const keyHeld = [];
for (let i = 0; i < keys; i++) {
	keyHeld.push(false);
}
// Audio
// https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Simple_synth
const octaves = 4;
function createNoteTable() {
	const noteFreq = [
		32.70319566257483, // C
		34.64782887210901, // C#
		36.70809598967595, // D
		38.89087296526011, // D#
		41.20344461410874, // E
		43.65352892912549, // F
		46.2493028389543, // F#
		48.99942949771866, // G
		51.91308719749314, // G#
		55, // A
		58.27047018976124, // A#
		61.73541265701551, // B
	];
	for (let i = 12; i < octaves * 12; i++) {
		noteFreq.push(noteFreq[i - 12] * 2);
	}
	for (let octave = 1; octave < octaves; octave++) {
		noteFreq.push(
			Object.fromEntries(
				Object.entries(noteFreq[octave - 1]).map(([key, freq]) => [
					key,
					freq * 2,
				]),
			),
		);
	}
	console.log(noteFreq);
	return noteFreq;
}
const audioContext = new AudioContext();
const noteFreq = createNoteTable();
let mainGainNode = null;
mainGainNode = audioContext.createGain();
mainGainNode.connect(audioContext.destination);
mainGainNode.gain.value = 1.0;
const oscList = [];
for (let i = 0; i < octaves * 12; i++) {
	oscList[i] = null;
}
function playTone(freq) {
	const osc = audioContext.createOscillator();
	osc.connect(mainGainNode);
	const type = "square";
	osc.type = type;
	osc.frequency.value = freq;
	osc.start();
	return osc;
}
function notePressed(key) {
	if (oscList[key] === null) {
		oscList[key] = playTone(noteFreq[key]);
	}
	console.log("play note!", key);
}
function noteReleased(key) {
	oscList[key].stop();
	oscList[key] = null;
	console.log("release note", key);
}
// Cache elements
const video = document.getElementById("video");
const canvas = document.getElementById("canvas");
const photo = document.getElementById("photo");
const startButton = document.getElementById("permissions-button");
// "Start Camera" button
startButton.addEventListener("click", () => {
	navigator.mediaDevices
		.getUserMedia({ video: true, audio: false })
		.then((stream) => {
			video.srcObject = stream;
			video.play();
			startButton.style.display = "none";
			processFrame();
		})
		.catch((err) => {
			console.error(`An error occurred: ${err}`);
		});
});
video.addEventListener("canplay", (ev) => {
	if (!streaming) {
		height = video.videoHeight / (video.videoWidth / width);

		video.setAttribute("width", width);
		video.setAttribute("height", height);
		canvas.setAttribute("width", width);
		canvas.setAttribute("height", height);
		streaming = true;
	}
});
function clearCanvas() {
	const ctx = canvas.getContext("2d");
	ctx.fillStyle = "#aaaaaa";
	ctx.fillRect(0, 0, canvas.width, canvas.height);
}
function processFrame() {
	const ctx = canvas.getContext("2d");
	if (width && height) {
		// Render the video
		canvas.width = width;
		canvas.height = height;
		ctx.scale(-1, 1);
		ctx.drawImage(video, -width, 0, width, height);
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		// Scan pixels
		const keyWidth = Math.floor(width / keys);
		const keyHeight = 40;
		const data = ctx.getImageData(0, 0, width, height);
		const pixels = data.data;
		// Render the piano on top of it
		ctx.lineWidth = 1;
		ctx.strokeStyle = "black";
		ctx.globalAlpha = 0.5;
		for (let i = 0; i < keys; i++) {
			// Set the color to be the average color of all pixels in the area
			let average = 0;
			for (let x = keyWidth * i; x < keyWidth * (i + 1); x++) {
				for (let y = height - keyHeight; y < height; y++) {
					const index = (x * 4) + (y * width * 4);
					average += pixels[index + 0];
					average += pixels[index + 1];
					average += pixels[index + 2];
				}
			}
			const total = (keyWidth * keyHeight * 3);
			average /= total;
			ctx.strokeStyle = "black";
			if (average > 75) {
				ctx.fillStyle = "red";
				// Pressing down a key
				if (!keyHeld[i]) {
					keyHeld[i] = true;
					notePressed(i + 24);
				}
			} else {
				ctx.fillStyle = (pianoKeys[i % pianoKeys.length] == 0 ? "white" : "black");
				// Releasing a key
				if (keyHeld[i]) {
					keyHeld[i] = false;
					noteReleased(i + 24);
				}
			}
			ctx.beginPath();
			ctx.rect(keyWidth * i, height - keyHeight, keyWidth, keyHeight);
			ctx.fill();
			ctx.stroke();
		}
		ctx.globalAlpha = 1.0;
	} else {
		clearCanvas();
	}
	// Continue looping - not sure if setTimeout or requestAnimationFrame is better?
	//requestAnimationFrame(processFrame);
	setTimeout(() => {
		processFrame();
	}, 0);
}
// Run at the start
clearCanvas();
