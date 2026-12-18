// 0583: a pin tap starts the waiting page sheet up through the registered
// opener, once per press, and nothing after the sheet unregisters.
import { expect, jest, test } from "@jest/globals";

import {
  preOpenSheet,
  registerSheetPreOpen,
} from "@/components/map/services/sheetPreOpen";

test("calls the registered sheet, and nothing once it is gone", () => {
  const open = jest.fn();
  const unregister = registerSheetPreOpen(open);
  preOpenSheet();
  expect(open).toHaveBeenCalledTimes(1);
  unregister();
  preOpenSheet();
  expect(open).toHaveBeenCalledTimes(1);
});

test("an old sheet's cleanup leaves a newer one registered", () => {
  const old = jest.fn();
  const fresh = jest.fn();
  const unregisterOld = registerSheetPreOpen(old);
  const unregisterFresh = registerSheetPreOpen(fresh);
  unregisterOld();
  preOpenSheet();
  expect(fresh).toHaveBeenCalledTimes(1);
  expect(old).not.toHaveBeenCalled();
  unregisterFresh();
});
