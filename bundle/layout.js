// Shared 960 x 540 slide geometry for preview and editable PPTX.
const rect = (x, y, w, h, color, kind = "rect") => ({ kind, x, y, w, h, color });
const label = (value, x, y, w, h, size, color, bold = false) => ({ kind: "text", value, x, y, w, h, size, color, bold });
export function layout(slide, index, total) {
    const items = [];
    const add = (...parts) => items.push(...parts);
    const folio = String(index + 1).padStart(2, "0") + " / " + String(total).padStart(2, "0");
    if (index === 0) add(rect(0, 0, 960, 540, "102B43"), rect(58, 56, 42, 5, "F0A45D"), label("BRIEFDECK  /  PRESENTATION", 58, 73, 520, 22, 13, "9DBEC5", true), label(slide.title, 58, 121, 530, 112, 36, "FFFFFF", true));
    if (index === 0) slide.bullets.forEach((b, j) => add(rect(58, 267 + j * 66, 6, 6, "F0A45D", "ellipse"), label(b, 78, 258 + j * 66, 492, 54, 17, "DCE8E9")));
    if (index === 0) add(rect(708, 64, 152, 152, "29546A", "ellipse"), rect(748, 104, 72, 72, "E9A25E", "ellipse"), rect(645, 225, 242, 196, "F4F2E9"), rect(672, 256, 120, 8, "C1D5D2"), rect(672, 279, 182, 8, "C1D5D2"), rect(672, 302, 148, 8, "C1D5D2"), rect(672, 339, 61, 47, "2E8B83"), rect(748, 323, 46, 63, "EDA55E"), rect(809, 346, 45, 40, "AEC8C0"));
    if (index === 0) add(label("BRIEFDECK", 58, 492, 250, 18, 11, "9DBEC5", true), label(folio, 844, 492, 60, 18, 11, "9DBEC5", true));
    if (index === 0) return items;
    if (index === total - 1) add(rect(0, 0, 960, 540, "EAF2EF"), rect(640, 0, 320, 540, "1B5360"), rect(58, 57, 42, 5, "E08E58"), label("BRIEFDECK  /  CLOSING", 58, 74, 510, 22, 13, "2E7776", true), label(slide.title, 58, 121, 515, 110, 34, "16364A", true));
    if (index === total - 1) slide.bullets.forEach((b, j) => add(rect(58, 261 + j * 66, 28, 28, "2E8B83", "ellipse"), label(String(j + 1), 67, 264 + j * 66, 14, 19, 12, "FFFFFF", true), label(b, 102, 258 + j * 66, 470, 54, 17, "24434B")));
    if (index === total - 1) add(rect(690, 138, 220, 220, "347B79", "ellipse"), rect(728, 176, 144, 144, "E6B277", "ellipse"), rect(765, 213, 70, 70, "1B5360", "ellipse"), rect(687, 385, 226, 5, "A5CAC0"), label("BRIEFDECK", 58, 492, 250, 18, 11, "54847E", true), label(folio, 844, 492, 60, 18, 11, "C5E0D8", true));
    if (index === total - 1) return items;
    add(rect(0, 0, 960, 540, "F7F8F4"), rect(58, 52, 39, 5, "E4935A"), label("BRIEFDECK  /  INSIGHTS", 58, 69, 520, 20, 12, "4B827D", true), label(slide.title, 58, 100, 844, 70, 30, "173A4A", true));
    add(rect(58, 477, 844, 1, "D4E4DF"), label("BRIEFDECK", 58, 492, 240, 18, 11, "68918B", true), label(folio, 844, 492, 60, 18, 11, "68918B", true));
    if (index % 2 === 1) slide.bullets.forEach((b, j) => add(rect(58, 180 + j * 92, 545, 78, "FFFFFF"), rect(76, 200 + j * 92, 34, 34, "D9EFEB", "ellipse"), label(String(j + 1), 88, 207 + j * 92, 14, 18, 12, "277C77", true), label(b, 128, 190 + j * 92, 449, 61, 18, "24434B")));
    if (index % 2 === 1) add(rect(650, 183, 239, 242, "E0EFEB"), rect(678, 216, 180, 134, "FFFFFF"), rect(702, 242, 133, 6, "A6CCC2"), rect(702, 264, 92, 6, "A6CCC2"), rect(700, 304, 31, 31, "E4975D", "ellipse"), rect(742, 299, 32, 36, "2E8B83"), rect(785, 284, 32, 51, "9ECABF"), rect(671, 375, 196, 7, "77B4AA"));
    const count = slide.bullets.length;
    const width = Math.floor((844 - (count - 1) * 18) / count);
    if (index % 2 === 0) slide.bullets.forEach((b, j) => add(rect(58 + j * (width + 18), 184, width, 244, "FFFFFF"), rect(76 + j * (width + 18), 207, 42, 42, j === 1 ? "E8A46E" : "2E8B83", "ellipse"), label(String(j + 1).padStart(2, "0"), 85 + j * (width + 18), 219, 28, 18, 12, "FFFFFF", true), rect(76 + j * (width + 18), 270, 38, 3, "A7CEC5"), label(b, 76 + j * (width + 18), 291, width - 36, 116, 18, "24434B")));
    return items;
    
}