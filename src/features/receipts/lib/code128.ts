/**
 * Code 128, set C: two digits per symbol, which is all a receipt number needs
 * and what any USB barcode scanner reads. Each pattern is the widths, in
 * modules, of its bars and spaces, alternating and starting with a bar.
 */
const PATTERNS = [
  "212222", "222122", "222221", "121223", "121322", "131222", "122213", "122312", "132212", "221213",
  "221312", "231212", "112232", "122132", "122231", "113222", "123122", "123221", "223211", "221132",
  "221231", "213212", "223112", "312131", "311222", "321122", "321221", "312212", "322112", "322211",
  "212123", "212321", "232121", "111323", "131123", "131321", "112313", "132113", "132311", "211313",
  "231113", "231311", "112133", "112331", "132131", "113123", "113321", "133121", "313121", "211331",
  "231131", "213113", "213311", "213131", "311123", "311321", "331121", "312113", "312311", "332111",
  "314111", "221411", "431111", "111224", "111422", "121124", "121421", "141122", "141221", "112214",
  "112412", "122114", "122411", "142112", "142211", "241211", "221114", "413111", "241112", "134111",
  "111242", "121142", "121241", "114212", "124112", "124211", "411212", "421112", "421211", "212141",
  "214121", "412121", "111143", "111341", "131141", "114113", "114311", "411113", "411311", "113141",
  "114131", "311141", "411131", "211412", "211214", "211232",
];
const START_C = 105;
const STOP = "2331112";

/**
 * The bars for a string of digits, as [x, width] runs in modules, and the
 * total width in modules (quiet zones not included). An odd number of digits
 * gets a leading zero.
 */
export function code128C(digits: string): { bars: [number, number][]; width: number } {
  if (!/^\d+$/.test(digits)) throw new Error("Code 128 set C encodes digits only.");
  const even = digits.length % 2 ? `0${digits}` : digits;

  const values = [START_C];
  for (let i = 0; i < even.length; i += 2) values.push(Number(even.slice(i, i + 2)));
  // The check symbol: the start value plus each symbol times its position, mod 103.
  values.push(values.reduce((sum, value, i) => sum + value * Math.max(i, 1), 0) % 103);

  const widths = [...values.map((v) => PATTERNS[v]).join(""), ...STOP].map(Number);
  const bars: [number, number][] = [];
  let x = 0;
  widths.forEach((width, i) => {
    if (i % 2 === 0) bars.push([x, width]); // Even positions are bars, odd ones spaces.
    x += width;
  });
  return { bars, width: x };
}
