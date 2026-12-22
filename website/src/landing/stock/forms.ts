import captured from "../captures/stock-forms.json";
import { bookOf } from "../forms/book";
import type { Forms } from "../forms/types";

export const BOOK = bookOf(captured as unknown as Forms);
