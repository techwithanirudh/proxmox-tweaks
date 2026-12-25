import captured from "../captures/restyled-forms.json";
import { bookOf } from "./book";
import type { Forms } from "./types";

export const BOOK = bookOf(captured as unknown as Forms);
