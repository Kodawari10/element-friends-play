use element_friends::ElementFriends::{Discovered, Event, LegendaryBadge, WorldFirst};
use element_friends::recipes::{
    ELEMENT_COUNT, RECIPE_COUNT, TABLE_FINGERPRINT, legendary_elements, recipes,
};
use element_friends::{IElementFriendsDispatcher, IElementFriendsDispatcherTrait, Recipe, Step};
use openzeppelin_interfaces::token::erc721::{
    IERC721Dispatcher, IERC721DispatcherTrait, IERC721MetadataDispatcher,
    IERC721MetadataDispatcherTrait,
};
use snforge_std::{
    ContractClassTrait, DeclareResultTrait, EventSpyAssertionsTrait, declare, spy_events,
    start_cheat_caller_address, stop_cheat_caller_address,
};
use starknet::ContractAddress;
use crate::playthrough::full_playthrough;

// element ids (from contracts/element_ids.json)
const WATER: u16 = 1;
const FIRE: u16 = 2;
const EARTH: u16 = 3;
const AIR: u16 = 4;
const STEAM: u16 = 5;
const MUD: u16 = 6;
const PUDDLE: u16 = 14;
const UNICORN: u16 = 82;

fn OWNER() -> ContractAddress {
    'owner'.try_into().unwrap()
}
fn ALICE() -> ContractAddress {
    'alice'.try_into().unwrap()
}
fn BOB() -> ContractAddress {
    'bob'.try_into().unwrap()
}

fn deploy() -> (IElementFriendsDispatcher, ContractAddress) {
    let class = declare("ElementFriends").unwrap().contract_class();
    let base_uri: ByteArray = "https://example.com/friends/";
    let mut calldata = array![];
    OWNER().serialize(ref calldata);
    base_uri.serialize(ref calldata);
    let (addr, _) = class.deploy(@calldata).unwrap();
    (IElementFriendsDispatcher { contract_address: addr }, addr)
}

fn as_player(addr: ContractAddress, who: ContractAddress) {
    start_cheat_caller_address(addr, who);
}

fn mint_bases(ef: IElementFriendsDispatcher) {
    ef.discover(WATER, 0, 0);
    ef.discover(FIRE, 0, 0);
    ef.discover(EARTH, 0, 0);
    ef.discover(AIR, 0, 0);
}

#[test]
fn test_constructor_registers_generated_table() {
    let (ef, addr) = deploy();
    let meta = IERC721MetadataDispatcher { contract_address: addr };
    assert_eq!(meta.name(), "Element Friends");
    assert_eq!(meta.symbol(), "EFRIEND");
    assert_eq!(ef.element_count(), ELEMENT_COUNT);
    assert_eq!(ef.recipe_count(), RECIPE_COUNT);
    assert_eq!(ef.table_fingerprint(), TABLE_FINGERPRINT);
    assert!(ef.is_base(WATER) && ef.is_base(AIR) && !ef.is_base(STEAM));
    assert!(ef.is_legendary(UNICORN) && !ef.is_legendary(STEAM));
    // every generated recipe is registered, in both orders
    for r in recipes() {
        assert_eq!(ef.recipe_result(*r.a, *r.b), *r.result);
        assert_eq!(ef.recipe_result(*r.b, *r.a), *r.result);
    }
    assert_eq!(ef.recipe_result(STEAM, EARTH), 0);
}

#[test]
fn test_base_elements_are_free_to_mint_and_emit_events() {
    let (ef, addr) = deploy();
    let mut spy = spy_events();
    as_player(addr, ALICE());
    let token = ef.discover(WATER, 0, 0);
    assert_eq!(token, 1);
    assert!(ef.has_discovered(ALICE(), WATER));
    assert_eq!(ef.token_of(ALICE(), WATER), 1);
    assert_eq!(ef.element_of_token(1), WATER);
    assert_eq!(ef.discovered_count(ALICE()), 1);
    let nft = IERC721Dispatcher { contract_address: addr };
    assert_eq!(nft.owner_of(1), ALICE());
    assert_eq!(nft.balance_of(ALICE()), 1);
    spy
        .assert_emitted(
            @array![
                (
                    addr,
                    Event::Discovered(
                        Discovered {
                            player: ALICE(),
                            element: WATER,
                            token_id: 1,
                            ingredient_a: 0,
                            ingredient_b: 0,
                            discovered_count: 1,
                        },
                    ),
                ),
            ],
        );
}

#[test]
fn test_combination_requires_owning_both_ingredients() {
    let (ef, addr) = deploy();
    as_player(addr, ALICE());
    ef.discover(WATER, 0, 0);
    ef.discover(FIRE, 0, 0);
    // order-independent: fire + water works too
    let t = ef.discover(STEAM, FIRE, WATER);
    assert_eq!(t, 3);
    ef.discover(PUDDLE, WATER, WATER); // same-element recipe
    assert_eq!(ef.discoveries_of(ALICE()), array![WATER, FIRE, STEAM, PUDDLE]);
    assert_eq!(ef.discovered_count(ALICE()), 4);
}

#[test]
#[should_panic(expected: 'EF: missing ingredient')]
fn test_cannot_mint_without_ingredients() {
    let (ef, addr) = deploy();
    as_player(addr, ALICE());
    ef.discover(WATER, 0, 0);
    ef.discover(MUD, WATER, EARTH); // earth not owned
}

#[test]
#[should_panic(expected: 'EF: invalid recipe')]
fn test_invalid_recipe_rejected() {
    let (ef, addr) = deploy();
    as_player(addr, ALICE());
    mint_bases(ef);
    ef.discover(STEAM, WATER, EARTH); // water + earth is mud, not steam
}

#[test]
#[should_panic(expected: 'EF: already discovered')]
fn test_cannot_mint_twice() {
    let (ef, addr) = deploy();
    as_player(addr, ALICE());
    ef.discover(WATER, 0, 0);
    ef.discover(WATER, 0, 0);
}

#[test]
#[should_panic(expected: 'EF: unknown element')]
fn test_unknown_element_rejected() {
    let (ef, addr) = deploy();
    as_player(addr, ALICE());
    ef.discover(ELEMENT_COUNT + 1, 0, 0);
}

#[test]
#[should_panic(expected: 'EF: base needs no ingredients')]
fn test_base_with_ingredients_rejected() {
    let (ef, addr) = deploy();
    as_player(addr, ALICE());
    ef.discover(WATER, 0, 0);
    ef.discover(FIRE, WATER, WATER);
}

#[test]
#[should_panic(expected: 'EF: soulbound, not transferable')]
fn test_discoveries_are_soulbound() {
    let (ef, addr) = deploy();
    as_player(addr, ALICE());
    ef.discover(WATER, 0, 0);
    IERC721Dispatcher { contract_address: addr }.transfer_from(ALICE(), BOB(), 1);
}

#[test]
fn test_full_playthrough_mints_every_friend_and_legendary_badges() {
    let (ef, addr) = deploy();
    let mut spy = spy_events();
    as_player(addr, ALICE());
    let minted = ef.discover_batch(full_playthrough());
    assert_eq!(minted, ELEMENT_COUNT.into());
    assert_eq!(ef.discovered_count(ALICE()), ELEMENT_COUNT.into());
    assert_eq!(ef.legendary_count(ALICE()), legendary_elements().len());
    assert!(ef.has_legendary_badge(ALICE()));
    assert_eq!(ef.discoveries_of(ALICE()).len(), ELEMENT_COUNT.into());
    assert_eq!(IERC721Dispatcher { contract_address: addr }.balance_of(ALICE()), ELEMENT_COUNT.into());
    let token = ef.token_of(ALICE(), UNICORN);
    assert_eq!(ef.element_of_token(token), UNICORN);
    // the first player through the whole game holds every (non-base) world first
    assert_eq!(ef.world_found_count(), ELEMENT_COUNT - 4);
    assert_eq!(ef.world_firsts_of(ALICE()), (ELEMENT_COUNT - 4).into());
    assert_eq!(ef.first_discoverer(UNICORN), ALICE());
    spy
        .assert_emitted(
            @array![
                (
                    addr,
                    Event::LegendaryBadge(
                        LegendaryBadge {
                            player: ALICE(),
                            element: UNICORN,
                            legendary_count: position_of(legendary_order(), UNICORN) + 1,
                        },
                    ),
                ),
            ],
        );
    // syncing again is idempotent
    assert_eq!(ef.discover_batch(full_playthrough()), 0);
}

// order in which legendary friends appear in the playthrough
fn legendary_order() -> Array<u16> {
    let mut out = array![];
    for s in full_playthrough() {
        let s: Step = *s;
        for l in legendary_elements() {
            if *l == s.element {
                out.append(s.element);
            }
        }
    }
    out
}
fn position_of(list: Array<u16>, x: u16) -> u32 {
    let mut i: u32 = 0;
    let mut found: u32 = 0;
    for v in list {
        if v == x {
            found = i;
        }
        i += 1;
    }
    found
}

#[test]
fn test_batch_skips_owned_and_validates_order() {
    let (ef, addr) = deploy();
    as_player(addr, ALICE());
    ef.discover(WATER, 0, 0);
    let steps = array![
        Step { element: WATER, ingredient_a: 0, ingredient_b: 0 },
        Step { element: FIRE, ingredient_a: 0, ingredient_b: 0 },
        Step { element: STEAM, ingredient_a: WATER, ingredient_b: FIRE },
    ];
    assert_eq!(ef.discover_batch(steps.span()), 2);
    assert!(ef.has_discovered(ALICE(), STEAM));
}

#[test]
fn test_leaderboard_lists_players_with_counts() {
    let (ef, addr) = deploy();
    as_player(addr, ALICE());
    mint_bases(ef);
    ef.discover(STEAM, WATER, FIRE);
    stop_cheat_caller_address(addr);
    as_player(addr, BOB());
    ef.discover(EARTH, 0, 0);
    assert_eq!(ef.player_count(), 2);
    let board = ef.leaderboard(0, 10);
    assert_eq!(board.len(), 2);
    assert_eq!(*board.at(0).player, ALICE());
    assert_eq!(*board.at(0).discovered, 5);
    assert_eq!(*board.at(1).player, BOB());
    assert_eq!(*board.at(1).discovered, 1);
    assert_eq!(ef.leaderboard(1, 10).len(), 1);
    assert_eq!(ef.leaderboard(5, 10).len(), 0);
}

#[test]
fn test_token_uri_uses_base_uri() {
    let (ef, addr) = deploy();
    as_player(addr, ALICE());
    ef.discover(WATER, 0, 0);
    assert_eq!(IERC721MetadataDispatcher { contract_address: addr }.token_uri(1), "https://example.com/friends/1");
}

#[test]
fn test_owner_can_grow_the_game() {
    let (ef, addr) = deploy();
    as_player(addr, OWNER());
    let new_id = ELEMENT_COUNT + 1;
    ef.add_elements(new_id, array![new_id].span());
    ef.add_recipes(array![Recipe { a: STEAM, b: MUD, result: new_id }].span(), 'v2');
    assert_eq!(ef.element_count(), new_id);
    assert_eq!(ef.recipe_count(), RECIPE_COUNT + 1);
    assert_eq!(ef.table_fingerprint(), 'v2');
    assert!(ef.is_legendary(new_id));
    stop_cheat_caller_address(addr);
    as_player(addr, ALICE());
    mint_bases(ef);
    ef.discover(STEAM, WATER, FIRE);
    ef.discover(MUD, EARTH, WATER);
    ef.discover(new_id, MUD, STEAM);
    assert_eq!(ef.legendary_count(ALICE()), 1);
}

#[test]
#[should_panic(expected: 'Caller is not the owner')]
fn test_only_owner_adds_recipes() {
    let (ef, addr) = deploy();
    as_player(addr, ALICE());
    ef.add_recipes(array![Recipe { a: STEAM, b: MUD, result: 7 }].span(), 0);
}

#[test]
#[should_panic(expected: 'EF: recipe conflict')]
fn test_existing_recipes_cannot_change() {
    let (ef, addr) = deploy();
    as_player(addr, OWNER());
    ef.add_recipes(array![Recipe { a: WATER, b: FIRE, result: MUD }].span(), 0);
}

#[test]
#[should_panic(expected: 'EF: element count can only grow')]
fn test_elements_cannot_shrink() {
    let (ef, addr) = deploy();
    as_player(addr, OWNER());
    ef.add_elements(3, array![].span());
}

#[test]
fn test_world_firsts_remember_the_first_finder() {
    let (ef, addr) = deploy();
    let zero: ContractAddress = 0.try_into().unwrap();
    assert_eq!(ef.first_discoverer(STEAM), zero);
    assert_eq!(ef.world_found_count(), 0);
    let mut spy = spy_events();
    as_player(addr, ALICE());
    mint_bases(ef);
    // base friends never count as world firsts
    assert_eq!(ef.first_discoverer(WATER), zero);
    assert_eq!(ef.world_found_count(), 0);
    ef.discover(STEAM, WATER, FIRE);
    stop_cheat_caller_address(addr);
    assert_eq!(ef.first_discoverer(STEAM), ALICE());
    assert_eq!(ef.world_firsts_of(ALICE()), 1);
    assert_eq!(ef.world_found_count(), 1);
    spy
        .assert_emitted(
            @array![
                (
                    addr,
                    Event::WorldFirst(
                        WorldFirst { player: ALICE(), element: STEAM, world_found: 1, player_firsts: 1 },
                    ),
                ),
            ],
        );
    // Bob finds Steam second (no world first) and Mud first
    as_player(addr, BOB());
    let steps = array![
        Step { element: WATER, ingredient_a: 0, ingredient_b: 0 },
        Step { element: FIRE, ingredient_a: 0, ingredient_b: 0 },
        Step { element: EARTH, ingredient_a: 0, ingredient_b: 0 },
        Step { element: STEAM, ingredient_a: FIRE, ingredient_b: WATER },
        Step { element: MUD, ingredient_a: WATER, ingredient_b: EARTH },
    ];
    ef.discover_batch(steps.span());
    stop_cheat_caller_address(addr);
    assert_eq!(ef.first_discoverer(STEAM), ALICE());
    assert_eq!(ef.first_discoverer(MUD), BOB());
    assert_eq!(ef.world_firsts_of(ALICE()), 1);
    assert_eq!(ef.world_firsts_of(BOB()), 1);
    assert_eq!(ef.world_found_count(), 2);
    // Alice finding Mud later doesn't steal Bob's first
    as_player(addr, ALICE());
    ef.discover(MUD, EARTH, WATER);
    assert_eq!(ef.first_discoverer(MUD), BOB());
    assert_eq!(ef.world_firsts_of(ALICE()), 1);
    assert_eq!(ef.world_found_count(), 2);
}
