/** JSON column values as Prisma returns them (and the browser receives them). */
export type JsonObject = { [key in string]?: JsonValue };

export type JsonValue = string | number | boolean | null | JsonValue[] | JsonObject;
