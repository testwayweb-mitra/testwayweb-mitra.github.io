// Registers Antar Desa's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called as website_<name>.
//
// Both actions wrap methods on the page object script.js exports, so the assistant and
// the page form follow one set of rules. This module imports script.js through the same
// URL index.html uses, so both share the state.
import { App } from "./script.js";

/**
 * Describes Antar Desa's operations as actions an agent can call.
 *
 * Every action here only reads or calculates; none of them changes the page or books
 * anything. Operations refuse bad input by returning {ok: false, reason, field}.
 */
class SiteActions {
  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.quoteAction());
  }

  /**
   * Describe the read action that returns the served cities and the page's rules.
   *
   * :return: The action definition.
   */
  static readStateAction() {
    return {
      name: "get_site_state",
      description: "Read the served cities with their per-kg rate in rupiah, region and estimated days, the shipping rules (weight range, cut-off time, allowed goods, payment, coverage), the warehouse address, phone and opening hours, the link to the partner shop, and the last quote this tab calculated. Call it before answering about any of these, and again in every turn that needs them: the visitor also uses this page.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.readState,
    };
  }

  /**
   * Return a fresh copy of the page state.
   *
   * :return: The page state as plain JSON data.
   */
  static readState() {
    return App.page ? App.page.getState() : App.ratesState();
  }

  /**
   * Describe the action that calculates one shipping quote.
   *
   * :return: The action definition.
   */
  static quoteAction() {
    return {
      name: "quote_shipping",
      description: "Calculate the shipping cost for one city and one whole-kilogram weight. Give a city id and a weight in kg from website_get_site_state; it refuses anything outside the site's own range. Leaves the page's calculator untouched and books nothing. Returns the rate, the total in rupiah, and the estimated days.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["cityId", "weight"],
        properties: {
          cityId: {
            type: "string",
            enum: App.CITIES.map((city) => city.id),
            description: "A city id from website_get_site_state.",
          },
          weight: {
            type: "integer",
            minimum: 1,
            maximum: 25,
            description: "Weight in whole kilograms.",
          },
        },
      },
      execute: SiteActions.quote,
    };
  }

  /**
   * Calculate a quote through the page's own operation.
   *
   * :param args: Arguments already checked against inputSchema, with cityId and weight.
   * :return: The quote, or a refusal.
   */
  static quote(args) {
    if (App.page) {
      return App.page.quote(args.cityId, args.weight);
    }
    return App.computeQuote(args.cityId, args.weight);
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
