import { NextResponse } from "next/server";
import { ConflictError, NotFoundError } from "./store";

export function handleError(err: unknown) {
  if (err instanceof ConflictError) {
    return NextResponse.json({ error: err.message, version: err.currentVersion }, { status: 409 });
  }
  if (err instanceof NotFoundError) {
    return NextResponse.json({ error: err.message }, { status: 404 });
  }
  console.error(err);
  return NextResponse.json({ error: "Something went wrong on the server." }, { status: 500 });
}
