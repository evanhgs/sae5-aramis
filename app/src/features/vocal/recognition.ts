/**
 * const recognition = new window.webkitSpeechRecognition();
 * recognition.lang = "fr-FR";
 *
 * recognition.onresult = (event) => {
 *     const transcript = event.results[0][0].transcript;
 *
 *     if (transcript.includes("valide")) {
 *         updateStatut("TERMINE");
 *     }
 *
 *     if (transcript.includes("manquant")) {
 *         updateStatut("MANQUANT");
 *     }
 * };
 *
 * export default recognition;
 */