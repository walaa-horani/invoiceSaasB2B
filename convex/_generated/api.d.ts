/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as customers from "../customers.js";
import type * as debug from "../debug.js";
import type * as emails from "../emails.js";
import type * as http from "../http.js";
import type * as invoices from "../invoices.js";
import type * as permissions from "../permissions.js";
import type * as seed from "../seed.js";
import type * as stripe from "../stripe.js";
import type * as stripeMutations from "../stripeMutations.js";
import type * as transactions from "../transactions.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  customers: typeof customers;
  debug: typeof debug;
  emails: typeof emails;
  http: typeof http;
  invoices: typeof invoices;
  permissions: typeof permissions;
  seed: typeof seed;
  stripe: typeof stripe;
  stripeMutations: typeof stripeMutations;
  transactions: typeof transactions;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
