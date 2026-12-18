//! Element Friends: on-chain discovery registry for the cute element-combining game.
//!
//! * Every friend you discover can be minted as a soulbound (non-transferable) ERC-721 collectible.
//! * The four base friends (Water, Fire, Earth, Air) are free to mint.
//! * Any other friend can only be minted if the recipe is valid AND the player already owns both
//!   ingredient discoveries, so the on-chain collection is a provable record of real play.
//! * Legendary friends (final elements) also grant a legendary badge (counted per player).
//! * World firsts: the very first player to mint each non-base friend is remembered forever
//!   (`first_discoverer`), with a `WorldFirst` event and a per-player world-first count.
//! * The recipe table is generated from the game's js/data.js (`src/recipes.cairo`), so the game
//!   and the contract can't drift. The owner may append new elements/recipes as the game grows, but
//!   existing recipes can never be changed.

pub mod recipes;

use starknet::ContractAddress;

#[derive(Copy, Drop, Serde, PartialEq, Debug, starknet::Store)]
pub struct Recipe {
    pub a: u16,
    pub b: u16,
    pub result: u16,
}

/// One discovery step for `discover_batch`: mint `element` made from `ingredient_a + ingredient_b`
/// (both 0 for base elements).
#[derive(Copy, Drop, Serde, PartialEq, Debug)]
pub struct Step {
    pub element: u16,
    pub ingredient_a: u16,
    pub ingredient_b: u16,
}

#[derive(Copy, Drop, Serde, PartialEq, Debug)]
pub struct PlayerStats {
    pub player: ContractAddress,
    pub discovered: u32,
    pub legendary: u32,
}

#[starknet::interface]
pub trait IElementFriends<TState> {
    // ---- play ----
    fn discover(ref self: TState, element: u16, ingredient_a: u16, ingredient_b: u16) -> u256;
    fn discover_batch(ref self: TState, steps: Span<Step>) -> u32;
    // ---- views ----
    fn has_discovered(self: @TState, player: ContractAddress, element: u16) -> bool;
    fn token_of(self: @TState, player: ContractAddress, element: u16) -> u256;
    fn element_of_token(self: @TState, token_id: u256) -> u16;
    fn discoveries_of(self: @TState, player: ContractAddress) -> Array<u16>;
    fn discovered_count(self: @TState, player: ContractAddress) -> u32;
    fn legendary_count(self: @TState, player: ContractAddress) -> u32;
    fn has_legendary_badge(self: @TState, player: ContractAddress) -> bool;
    fn player_count(self: @TState) -> u32;
    fn leaderboard(self: @TState, offset: u32, limit: u32) -> Array<PlayerStats>;
    fn recipe_result(self: @TState, a: u16, b: u16) -> u16;
    fn is_base(self: @TState, element: u16) -> bool;
    fn is_legendary(self: @TState, element: u16) -> bool;
    fn element_count(self: @TState) -> u16;
    fn recipe_count(self: @TState) -> u32;
    fn table_fingerprint(self: @TState) -> felt252;
    // ---- world firsts ----
    /// The first player who minted `element` (zero address if nobody yet, and always zero for base friends).
    fn first_discoverer(self: @TState, element: u16) -> ContractAddress;
    /// How many friends `player` was the very first to find on Starknet.
    fn world_firsts_of(self: @TState, player: ContractAddress) -> u32;
    /// How many different non-base friends anyone has found on Starknet so far.
    fn world_found_count(self: @TState) -> u16;
    // ---- admin (append-only growth of the game) ----
    fn add_elements(ref self: TState, new_count: u16, legendary: Span<u16>);
    fn add_recipes(ref self: TState, recipes: Span<Recipe>, fingerprint: felt252);
}

#[starknet::contract]
pub mod ElementFriends {
    use core::num::traits::Zero;
    use openzeppelin_access::ownable::OwnableComponent;
    use openzeppelin_introspection::src5::SRC5Component;
    use openzeppelin_token::erc721::{
        ERC721Component, ERC721OwnerOfDefaultImpl, ERC721TokenURIDefaultImpl,
    };
    use starknet::storage::{
        Map, StorageMapReadAccess, StorageMapWriteAccess, StoragePointerReadAccess,
        StoragePointerWriteAccess,
    };
    use starknet::{ContractAddress, get_caller_address};
    use super::{IElementFriends, PlayerStats, Recipe, Step, recipes};

    component!(path: ERC721Component, storage: erc721, event: ERC721Event);
    component!(path: SRC5Component, storage: src5, event: SRC5Event);
    component!(path: OwnableComponent, storage: ownable, event: OwnableEvent);

    #[abi(embed_v0)]
    impl ERC721MixinImpl = ERC721Component::ERC721MixinImpl<ContractState>;
    impl ERC721InternalImpl = ERC721Component::InternalImpl<ContractState>;
    #[abi(embed_v0)]
    impl OwnableMixinImpl = OwnableComponent::OwnableMixinImpl<ContractState>;
    impl OwnableInternalImpl = OwnableComponent::InternalImpl<ContractState>;

    pub mod Errors {
        pub const UNKNOWN_ELEMENT: felt252 = 'EF: unknown element';
        pub const ALREADY_DISCOVERED: felt252 = 'EF: already discovered';
        pub const BAD_RECIPE: felt252 = 'EF: invalid recipe';
        pub const MISSING_INGREDIENT: felt252 = 'EF: missing ingredient';
        pub const BASE_NO_INGREDIENTS: felt252 = 'EF: base needs no ingredients';
        pub const SOULBOUND: felt252 = 'EF: soulbound, not transferable';
        pub const RECIPE_CONFLICT: felt252 = 'EF: recipe conflict';
        pub const SHRINK: felt252 = 'EF: element count can only grow';
    }

    #[storage]
    struct Storage {
        #[substorage(v0)]
        erc721: ERC721Component::Storage,
        #[substorage(v0)]
        src5: SRC5Component::Storage,
        #[substorage(v0)]
        ownable: OwnableComponent::Storage,
        recipe: Map<(u16, u16), u16>,
        base: Map<u16, bool>,
        legendary: Map<u16, bool>,
        elements: u16,
        recipes_n: u32,
        fingerprint: felt252,
        owned: Map<(ContractAddress, u16), u256>,
        token_element: Map<u256, u16>,
        next_token: u256,
        discovered: Map<ContractAddress, u32>,
        legendary_n: Map<ContractAddress, u32>,
        players: Map<u32, ContractAddress>,
        players_n: u32,
        first_by: Map<u16, ContractAddress>,
        firsts_n: Map<ContractAddress, u32>,
        world_n: u16,
    }

    #[event]
    #[derive(Drop, starknet::Event)]
    pub enum Event {
        #[flat]
        ERC721Event: ERC721Component::Event,
        #[flat]
        SRC5Event: SRC5Component::Event,
        #[flat]
        OwnableEvent: OwnableComponent::Event,
        Discovered: Discovered,
        LegendaryBadge: LegendaryBadge,
        RecipesAdded: RecipesAdded,
        WorldFirst: WorldFirst,
    }

    #[derive(Drop, PartialEq, Debug, starknet::Event)]
    pub struct Discovered {
        #[key]
        pub player: ContractAddress,
        #[key]
        pub element: u16,
        pub token_id: u256,
        pub ingredient_a: u16,
        pub ingredient_b: u16,
        pub discovered_count: u32,
    }

    #[derive(Drop, PartialEq, Debug, starknet::Event)]
    pub struct LegendaryBadge {
        #[key]
        pub player: ContractAddress,
        pub element: u16,
        pub legendary_count: u32,
    }

    /// Emitted when a player is the very first anywhere to mint a (non-base) friend.
    #[derive(Drop, PartialEq, Debug, starknet::Event)]
    pub struct WorldFirst {
        #[key]
        pub player: ContractAddress,
        #[key]
        pub element: u16,
        pub world_found: u16,
        pub player_firsts: u32,
    }

    #[derive(Drop, PartialEq, Debug, starknet::Event)]
    pub struct RecipesAdded {
        pub added: u32,
        pub total: u32,
        pub fingerprint: felt252,
    }

    /// Soulbound: tokens can be minted, never transferred or burned.
    impl SoulboundHooks of ERC721Component::ERC721HooksTrait<ContractState> {
        fn before_update(
            ref self: ERC721Component::ComponentState<ContractState>,
            to: ContractAddress,
            token_id: u256,
            auth: ContractAddress,
        ) {
            assert(self._owner_of(token_id).is_zero(), Errors::SOULBOUND);
        }
    }

    #[constructor]
    fn constructor(ref self: ContractState, owner: ContractAddress, base_uri: ByteArray) {
        self.erc721.initializer("Element Friends", "EFRIEND", base_uri);
        self.ownable.initializer(owner);
        self.elements.write(recipes::ELEMENT_COUNT);
        for b in recipes::base_elements() {
            self.base.write(*b, true);
        }
        for l in recipes::legendary_elements() {
            self.legendary.write(*l, true);
        }
        let n = self._store_recipes(recipes::recipes());
        self.fingerprint.write(recipes::TABLE_FINGERPRINT);
        self.emit(RecipesAdded { added: n, total: n, fingerprint: recipes::TABLE_FINGERPRINT });
        self.next_token.write(1);
    }

    #[generate_trait]
    impl Internal of InternalTrait {
        fn _key(a: u16, b: u16) -> (u16, u16) {
            if a <= b {
                (a, b)
            } else {
                (b, a)
            }
        }
        fn _store_recipes(ref self: ContractState, list: Span<Recipe>) -> u32 {
            let count = self.elements.read();
            let mut added: u32 = 0;
            for r in list {
                let r = *r;
                assert(r.a >= 1 && r.a <= count, Errors::UNKNOWN_ELEMENT);
                assert(r.b >= 1 && r.b <= count, Errors::UNKNOWN_ELEMENT);
                assert(r.result >= 1 && r.result <= count, Errors::UNKNOWN_ELEMENT);
                assert(!self.base.read(r.result), Errors::RECIPE_CONFLICT);
                let k = Self::_key(r.a, r.b);
                let cur = self.recipe.read(k);
                if cur == 0 {
                    self.recipe.write(k, r.result);
                    added += 1;
                } else {
                    // re-adding the same recipe is a no-op; changing it is forbidden
                    assert(cur == r.result, Errors::RECIPE_CONFLICT);
                }
            }
            self.recipes_n.write(self.recipes_n.read() + added);
            added
        }
        fn _mint_discovery(
            ref self: ContractState, player: ContractAddress, element: u16, a: u16, b: u16,
        ) -> u256 {
            assert(element >= 1 && element <= self.elements.read(), Errors::UNKNOWN_ELEMENT);
            assert(self.owned.read((player, element)) == 0, Errors::ALREADY_DISCOVERED);
            if self.base.read(element) {
                assert(a == 0 && b == 0, Errors::BASE_NO_INGREDIENTS);
            } else {
                assert(self.recipe.read(Self::_key(a, b)) == element, Errors::BAD_RECIPE);
                assert(self.owned.read((player, a)) != 0, Errors::MISSING_INGREDIENT);
                assert(self.owned.read((player, b)) != 0, Errors::MISSING_INGREDIENT);
            }
            let token_id = self.next_token.read();
            self.next_token.write(token_id + 1);
            self.owned.write((player, element), token_id);
            self.token_element.write(token_id, element);
            let n = self.discovered.read(player);
            if n == 0 {
                let p = self.players_n.read();
                self.players.write(p, player);
                self.players_n.write(p + 1);
            }
            self.discovered.write(player, n + 1);
            // mint (not safe_mint): player accounts are the recipients and no callback is needed
            self.erc721.mint(player, token_id);
            self
                .emit(
                    Discovered {
                        player,
                        element,
                        token_id,
                        ingredient_a: a,
                        ingredient_b: b,
                        discovered_count: n + 1,
                    },
                );
            if self.legendary.read(element) {
                let l = self.legendary_n.read(player) + 1;
                self.legendary_n.write(player, l);
                self.emit(LegendaryBadge { player, element, legendary_count: l });
            }
            if !self.base.read(element) && self.first_by.read(element).is_zero() {
                self.first_by.write(element, player);
                let w = self.world_n.read() + 1;
                self.world_n.write(w);
                let f = self.firsts_n.read(player) + 1;
                self.firsts_n.write(player, f);
                self.emit(WorldFirst { player, element, world_found: w, player_firsts: f });
            }
            token_id
        }
    }

    #[abi(embed_v0)]
    impl ElementFriendsImpl of IElementFriends<ContractState> {
        fn discover(ref self: ContractState, element: u16, ingredient_a: u16, ingredient_b: u16) -> u256 {
            self._mint_discovery(get_caller_address(), element, ingredient_a, ingredient_b)
        }

        /// Mints a whole chain of discoveries in order (used to sync offline progress in one
        /// transaction). Steps the player already owns are skipped, so syncing is idempotent.
        fn discover_batch(ref self: ContractState, steps: Span<Step>) -> u32 {
            let player = get_caller_address();
            let mut minted: u32 = 0;
            for s in steps {
                let s = *s;
                if self.owned.read((player, s.element)) == 0 {
                    self._mint_discovery(player, s.element, s.ingredient_a, s.ingredient_b);
                    minted += 1;
                }
            }
            minted
        }

        fn has_discovered(self: @ContractState, player: ContractAddress, element: u16) -> bool {
            self.owned.read((player, element)) != 0
        }
        fn token_of(self: @ContractState, player: ContractAddress, element: u16) -> u256 {
            self.owned.read((player, element))
        }
        fn element_of_token(self: @ContractState, token_id: u256) -> u16 {
            self.token_element.read(token_id)
        }
        fn discoveries_of(self: @ContractState, player: ContractAddress) -> Array<u16> {
            let mut out = array![];
            let count = self.elements.read();
            let mut i: u16 = 1;
            while i <= count {
                if self.owned.read((player, i)) != 0 {
                    out.append(i);
                }
                i += 1;
            }
            out
        }
        fn discovered_count(self: @ContractState, player: ContractAddress) -> u32 {
            self.discovered.read(player)
        }
        fn legendary_count(self: @ContractState, player: ContractAddress) -> u32 {
            self.legendary_n.read(player)
        }
        fn has_legendary_badge(self: @ContractState, player: ContractAddress) -> bool {
            self.legendary_n.read(player) > 0
        }
        fn player_count(self: @ContractState) -> u32 {
            self.players_n.read()
        }
        /// Page through all players (in order of first discovery); sort client-side.
        fn leaderboard(self: @ContractState, offset: u32, limit: u32) -> Array<PlayerStats> {
            let mut out = array![];
            let total = self.players_n.read();
            let mut i = offset;
            while i < total && i - offset < limit {
                let player = self.players.read(i);
                out
                    .append(
                        PlayerStats {
                            player,
                            discovered: self.discovered.read(player),
                            legendary: self.legendary_n.read(player),
                        },
                    );
                i += 1;
            }
            out
        }
        fn recipe_result(self: @ContractState, a: u16, b: u16) -> u16 {
            self.recipe.read(Internal::_key(a, b))
        }
        fn is_base(self: @ContractState, element: u16) -> bool {
            self.base.read(element)
        }
        fn is_legendary(self: @ContractState, element: u16) -> bool {
            self.legendary.read(element)
        }
        fn element_count(self: @ContractState) -> u16 {
            self.elements.read()
        }
        fn recipe_count(self: @ContractState) -> u32 {
            self.recipes_n.read()
        }
        fn table_fingerprint(self: @ContractState) -> felt252 {
            self.fingerprint.read()
        }

        fn first_discoverer(self: @ContractState, element: u16) -> ContractAddress {
            self.first_by.read(element)
        }
        fn world_firsts_of(self: @ContractState, player: ContractAddress) -> u32 {
            self.firsts_n.read(player)
        }
        fn world_found_count(self: @ContractState) -> u16 {
            self.world_n.read()
        }

        fn add_elements(ref self: ContractState, new_count: u16, legendary: Span<u16>) {
            self.ownable.assert_only_owner();
            let old = self.elements.read();
            assert(new_count >= old, Errors::SHRINK);
            self.elements.write(new_count);
            for l in legendary {
                // only brand-new elements can be flagged legendary
                assert(*l > old && *l <= new_count, Errors::UNKNOWN_ELEMENT);
                self.legendary.write(*l, true);
            }
        }
        fn add_recipes(ref self: ContractState, recipes: Span<Recipe>, fingerprint: felt252) {
            self.ownable.assert_only_owner();
            let added = self._store_recipes(recipes);
            self.fingerprint.write(fingerprint);
            self.emit(RecipesAdded { added, total: self.recipes_n.read(), fingerprint });
        }
    }
}
