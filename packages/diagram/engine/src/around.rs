//! The way of a line that goes only across and down, around what is in between. The way over the grid with the fewest
//! corners, and then the shortest, is taken. A corner costs as much as a long detour, so a line looks as a person would
//! draw it. Without walls it is the way that `src/lines/orthogonal.ts` finds.

use crate::grid::{Grid, JETTY, before};
use crate::heap::{Entry, Heap};
use crate::input::{Asked, Exit, Point, Wall, Way};

const CORNER: f64 = 1000.0;
/// What each pixel costs that is missing between a corner and a shape at an end.
const CROWDED: f64 = 3.0;
/// For each place on the grid: one for each way of coming to it, and one for beginning there.
const STATES: usize = 5;
const START: usize = 4;

#[derive(Clone, Copy)]
struct Known {
    /// The number of the search it is from: those of an earlier one count as unknown.
    number: u32,
    cost: f64,
    before: Option<usize>,
}
const UNKNOWN: Known = Known {
    number: 0,
    cost: 0.0,
    before: None,
};

#[derive(Default)]
pub struct Search {
    grid: Grid,
    known: Vec<Known>,
    open: Heap,
    number: u32,
    /// Without walls it goes on place by place just as `src/lines/orthogonal.ts`, so that of two ways as good the same
    /// one is found: a drawing looks the same wherever it is drawn. With walls it makes haste.
    is_plain: bool,
}

fn state(place: usize, way: Option<Way>) -> usize {
    place * STATES + way.map_or(START, |way| way as usize)
}
fn way_of(state: usize) -> Option<Way> {
    Way::ALL.get(state % STATES).copied()
}

/// How many corners a way has at least that goes this way now, and that comes in to a place so far ahead and so far to
/// the right. `turns` is how often it has turned to the right in all by then: 0 to 3. In the empty plane there is a way
/// with just as many.
fn corners_to(turns: usize, ahead: f64, right: f64) -> f64 {
    match turns {
        0 if right == 0.0 && ahead >= 0.0 => 0.0,
        0 if right != 0.0 && ahead > 0.0 => 2.0,
        2 if right != 0.0 => 2.0,
        0 | 2 => 4.0,
        1 if right > 0.0 && ahead >= 0.0 => 1.0,
        3 if right < 0.0 && ahead >= 0.0 => 1.0,
        _ => 3.0,
    }
}

/// The least that the way from there still costs, going this way now, if that is to be looked at. The better it is known, the fewer places are gone
/// to in vain.
fn least(exits: &[Exit], from: Point, way: Option<Way>) -> f64 {
    let mut found = f64::INFINITY;
    for exit in exits {
        let (x, y) = (exit.point.x - from.x, exit.point.y - from.y);
        let long = x.abs() + y.abs();
        if long >= found {
            continue;
        }
        let Some(way) = way else {
            let corners = if x == 0.0 || y == 0.0 { 0.0 } else { 1.0 };
            found = found.min(long + corners * CORNER);
            continue;
        };
        let (ahead, right) = match way {
            Way::North => (-y, x),
            Way::East => (x, y),
            Way::South => (y, -x),
            Way::West => (-x, -y),
        };
        let corners = match exit.way {
            // It comes in against the way that leads out
            Some(out) => corners_to((out as usize + 6 - way as usize) % 4, ahead, right),
            None if long == 0.0 => 0.0,
            None => (0..4)
                .map(|turns| corners_to(turns, ahead, right))
                .fold(4.0, f64::min),
        };
        found = found.min(long + corners * CORNER);
    }
    found
}

/// A little for a corner that is close to a shape, so that the middle between two is taken.
fn closeness(walls: [Option<Wall>; 2], at: Point) -> f64 {
    let near = walls.iter().flatten().fold(1000.0_f64, |near, wall| {
        near.min((at.x - wall.left).abs())
            .min((at.x - wall.right).abs())
            .min((at.y - wall.top).abs())
            .min((at.y - wall.bottom).abs())
    });
    10.0 / (1.0 + near)
}

/// More for a corner that is closer to a shape than a line should go straight before it, where there would be no room
/// for an arrow.
fn crowding(walls: [Option<Wall>; 2], at: Point) -> f64 {
    let missing = walls.iter().flatten().map(|wall| {
        let across = (wall.left - at.x).max(at.x - wall.right);
        let down = (wall.top - at.y).max(at.y - wall.bottom);
        (JETTY - across.max(down)).clamp(0.0, JETTY)
    });
    CROWDED * missing.sum::<f64>()
}

impl Search {
    fn point(&self, place: usize) -> Point {
        let wide = self.grid.xs.len();
        Point {
            x: self.grid.xs[place % wide],
            y: self.grid.ys[place / wide],
        }
    }

    fn place(&self, point: Point) -> usize {
        before(&self.grid.ys, point.y) * self.grid.xs.len() + before(&self.grid.xs, point.x)
    }

    fn reach(&mut self, state: usize, cost: f64, before: Option<usize>, rest: impl Fn() -> f64) {
        let known = &mut self.known[state];
        if known.number == self.number && cost >= known.cost {
            return;
        }
        *known = Known {
            number: self.number,
            cost,
            before,
        };
        self.open.put(Entry {
            least: cost + rest(),
            cost,
            ahead: if self.is_plain { 0.0 } else { cost },
            place: state,
        });
    }

    /// The points of the way from one end to the other, both among them.
    pub fn way(&mut self, asked: &Asked) -> Option<Vec<Point>> {
        if !self.grid.lay(asked) {
            return None;
        }
        let states = self.grid.places() * STATES;
        if self.known.len() < states {
            self.known.resize(states, UNKNOWN);
        }
        self.number = self.number.wrapping_add(1);
        if self.number == 0 {
            self.known.fill(UNKNOWN);
            self.number = 1;
        }
        self.open.clear();
        self.is_plain = asked.walls.is_empty();
        let is_plain = self.is_plain;
        let wide = self.grid.xs.len();
        let ends = &asked.to.exits;
        let arrivals: Vec<(usize, Option<Way>)> = ends
            .iter()
            .map(|exit| (self.place(exit.point), exit.way))
            .collect();
        // The last piece must go into the shape, not along it
        let is_end = |place: usize, way: Option<Way>| {
            arrivals.iter().any(|&(at, side)| {
                at == place && (side.is_none() || way.is_none() || side.map(Way::back) == way)
            })
        };
        for exit in &asked.from.exits {
            let from = state(self.place(exit.point), exit.way);
            self.reach(from, 0.0, None, || {
                least(ends, exit.point, exit.way.filter(|_| !is_plain))
            });
        }
        let walls = [asked.from.wall, asked.to.wall];
        while let Some(Entry { cost, place, .. }) = self.open.take() {
            let known = self.known[place];
            // A cheaper way to the same place was found meanwhile
            if known.cost.to_bits() != cost.to_bits() {
                continue;
            }
            let (way, at) = (way_of(place), place / STATES);
            if is_end(at, way) {
                return Some(self.corners(place));
            }
            // Worked out once for all that it leads to: a division takes as long as all the rest of a step
            let (i, j) = (at % wide, at / wide);
            let here = Point {
                x: self.grid.xs[i],
                y: self.grid.ys[j],
            };
            // A line does not turn right where it leaves a shape
            let tight = if known.before.is_none() { CORNER } else { 0.0 };
            // Added up in the same order as in orthogonal.ts, for the same last digits
            let turn = |total: f64| {
                let crowd = if is_plain { 0.0 } else { crowding(walls, here) };
                total + CORNER + tight + closeness(walls, here) + crowd
            };
            for next_way in Way::ALL {
                if way.map(Way::back) == Some(next_way) || !self.grid.is_open(at, next_way) {
                    continue;
                }
                let (next, there) = match next_way {
                    Way::North => (
                        at - wide,
                        Point {
                            y: self.grid.ys[j - 1],
                            ..here
                        },
                    ),
                    Way::East => (
                        at + 1,
                        Point {
                            x: self.grid.xs[i + 1],
                            ..here
                        },
                    ),
                    Way::South => (
                        at + wide,
                        Point {
                            y: self.grid.ys[j + 1],
                            ..here
                        },
                    ),
                    Way::West => (
                        at - 1,
                        Point {
                            x: self.grid.xs[i - 1],
                            ..here
                        },
                    ),
                };
                let long = (there.x - here.x).abs() + (there.y - here.y).abs();
                let straight = cost + long;
                let total = if way.is_none_or(|way| way == next_way) {
                    straight
                } else {
                    turn(straight)
                };
                let rest = || least(ends, there, (!is_plain).then_some(next_way));
                self.reach(state(next, Some(next_way)), total, Some(place), rest);
            }
        }
        None
    }

    /// Back from the end, without the places where the way goes straight on.
    fn corners(&self, last: usize) -> Vec<Point> {
        let mut points = Vec::new();
        let mut after = None;
        let mut next = Some(last);
        while let Some(state) = next {
            let before = self.known[state].before;
            let way = way_of(state);
            if after != way || before.is_none() || after.is_none() {
                points.push(self.point(state / STATES));
            }
            after = way;
            next = before;
        }
        points.reverse();
        points
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::input::Port;

    const fn at(x: f64, y: f64) -> Point {
        Point { x, y }
    }

    /// A shape of 100 by 60 with an exit in the middle of each side.
    fn shape(left: f64, top: f64) -> Port {
        let (right, bottom) = (left + 100.0, top + 60.0);
        let exits = [
            (at(left + 50.0, top), Way::North),
            (at(right, top + 30.0), Way::East),
            (at(left + 50.0, bottom), Way::South),
            (at(left, top + 30.0), Way::West),
        ];
        Port {
            exits: exits
                .into_iter()
                .map(|(point, way)| Exit {
                    point,
                    way: Some(way),
                })
                .collect(),
            wall: Some(Wall {
                left,
                top,
                right,
                bottom,
            }),
        }
    }
    fn free(point: Point) -> Port {
        Port {
            exits: vec![Exit { point, way: None }],
            wall: None,
        }
    }
    const fn wall(left: f64, top: f64, right: f64, bottom: f64) -> Wall {
        Wall {
            left,
            top,
            right,
            bottom,
        }
    }

    #[test]
    fn goes_straight_where_nothing_is_in_between() {
        let asked = Asked {
            from: shape(0.0, 0.0),
            to: shape(300.0, 0.0),
            walls: vec![],
        };
        let way = Search::default().way(&asked);
        assert_eq!(way, Some(vec![at(100.0, 30.0), at(300.0, 30.0)]));
    }

    #[test]
    fn goes_along_the_edge_of_a_wall_in_between() {
        let asked = Asked {
            from: free(at(0.0, 0.0)),
            to: free(at(200.0, 0.0)),
            walls: vec![wall(80.0, -40.0, 120.0, 50.0)],
        };
        let way = Search::default().way(&asked).unwrap();
        let edge = [at(0.0, -40.0), at(200.0, -40.0)];
        assert_eq!(
            way,
            [&[at(0.0, 0.0)], &edge[..], &[at(200.0, 0.0)]].concat()
        );
    }

    #[test]
    fn there_is_no_way_out_of_a_ring_of_walls() {
        let ring = [
            wall(-50.0, -50.0, 50.0, -40.0),
            wall(-50.0, 40.0, 50.0, 50.0),
            wall(-50.0, -50.0, -40.0, 50.0),
            wall(40.0, -50.0, 50.0, 50.0),
        ];
        let asked = Asked {
            from: free(at(0.0, 0.0)),
            to: free(at(200.0, 0.0)),
            walls: ring.to_vec(),
        };
        assert!(Search::default().way(&asked).is_none());
    }

    #[test]
    fn a_search_finds_the_same_after_others() {
        let near = Asked {
            from: shape(0.0, 0.0),
            to: shape(300.0, 200.0),
            walls: vec![wall(150.0, 0.0, 200.0, 180.0)],
        };
        let far = Asked {
            from: shape(0.0, 0.0),
            to: shape(900.0, 700.0),
            walls: (0..12)
                .map(|i| f64::from(i) * 60.0)
                .map(|x| wall(x + 130.0, x, x + 160.0, x + 90.0))
                .collect(),
        };
        let first = Search::default().way(&near);
        let mut search = Search::default();
        search.way(&far);
        assert_eq!(search.way(&near), first);
        // Also when the count of the searches begins anew
        search.number = u32::MAX;
        assert_eq!(search.way(&near), first);
    }

    #[test]
    fn a_page_with_too_many_places_is_not_searched() {
        let walls = (0..1000)
            .map(|i| f64::from(i) * 10.0)
            .map(|x| wall(x + 200.0, x + 200.0, x + 204.0, x + 204.0))
            .collect();
        let asked = Asked {
            from: free(at(0.0, 0.0)),
            to: free(at(1.0, 1.0)),
            walls,
        };
        assert!(Search::default().way(&asked).is_none());
    }
}
