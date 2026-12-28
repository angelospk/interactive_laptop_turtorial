/** Greek phones show a 24-hour clock without «π.μ./μ.μ.». */
export function phoneTime(at: Date): string {
	return at.toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit', hour12: false });
}
