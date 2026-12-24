//! The places where a line may turn: where the edges of the boxes, drawn on, cross each other.

use crate::input::{Asked, Exit, Port, Wall, Way};

/// How far a line goes straight before its first corner.
pub const JETTY: f64 = 20.0;
/// A page with more places than this is not searched: it would take seconds.
const MOST: usize = 2_000_000;

#[derive(Default)]
pub struct Grid {
    pub xs: Vec<f64>,
    pub ys: Vec<f64>,
    /// Whether the piece from a place to the next one across is in a wall, and that to the one below.
    across: Vec<bool>,
    down: Vec<bool>,
}

/// One axis of what is asked, so that both are gone through in the same way.
struct Axis {
    place: fn(&Exit) -> f64,
    edges: fn(&Wall) -> (f64, f64),
    /// The ways to the lower and to the higher numbers.
    ways: [Way; 2],
}

const ACROSS: Axis = Axis {
    place: |exit| exit.point.x,
    edges: |wall| (wall.left, wall.right),
    ways: [Way::West, Way::East],
};
const DOWN: Axis = Axis {
    place: |exit| exit.point.y,
    edges: |wall| (wall.top, wall.bottom),
    ways: [Way::North, Way::South],
};

fn lanes(found: &mut Vec<f64>, asked: &Asked, axis: &Axis) {
    found.clear();
    let ports = [&asked.from, &asked.to];
    let edges: Vec<(f64, f64)> = ports
        .iter()
        .filter_map(|port| port.wall.as_ref().map(axis.edges))
        .collect();
    // Those beside a box are left out where they would run close along the other one
    let is_close = |lane: f64| {
        edges.iter().any(|&(low, high)| {
            (lane < low && lane > low - JETTY) || (lane > high && lane < high + JETTY)
        })
    };
    let beside = |lane: f64, found: &mut Vec<f64>| {
        if !is_close(lane) {
            found.push(lane);
        }
    };
    for exit in ports.iter().flat_map(|port| &port.exits) {
        let place = (axis.place)(exit);
        found.push(place);
        match exit.way {
            Some(way) if way == axis.ways[0] => beside(place - JETTY, found),
            Some(way) if way == axis.ways[1] => beside(place + JETTY, found),
            _ => {}
        }
    }
    for &(low, high) in &edges {
        beside(low - JETTY, found);
        beside(high + JETTY, found);
    }
    if let [a, b] = edges[..] {
        // In the middle of the gap between the two boxes
        if a.1 < b.0 {
            found.push(f64::midpoint(a.1, b.0));
        }
        if b.1 < a.0 {
            found.push(f64::midpoint(b.1, a.0));
        }
    } else if let (Some(p), Some(q)) = (asked.from.exits.first(), asked.to.exits.first()) {
        found.push(f64::midpoint((axis.place)(p), (axis.place)(q)));
    }
    for wall in &asked.walls {
        let (low, high) = (axis.edges)(wall);
        found.push(low);
        found.push(high);
    }
    found.sort_unstable_by(f64::total_cmp);
    found.dedup();
}

/// How many lanes are before a place, and how many are before it or at it.
pub fn before(lanes: &[f64], place: f64) -> usize {
    lanes.partition_point(|&lane| lane < place)
}
fn up_to(lanes: &[f64], place: f64) -> usize {
    lanes.partition_point(|&lane| lane <= place)
}

impl Grid {
    /// Makes the grid anew. False when there are too many places.
    pub fn lay(&mut self, asked: &Asked) -> bool {
        lanes(&mut self.xs, asked, &ACROSS);
        lanes(&mut self.ys, asked, &DOWN);
        let places = self.places();
        if places > MOST {
            return false;
        }
        for pieces in [&mut self.across, &mut self.down] {
            pieces.clear();
            pieces.resize(places, false);
        }
        let wide = self.xs.len();
        for last in self.across.iter_mut().skip(wide - 1).step_by(wide) {
            *last = true;
        }
        for last in &mut self.down[places - wide..] {
            *last = true;
        }
        for port in [&asked.from, &asked.to] {
            self.build_around(port);
        }
        for wall in &asked.walls {
            self.build(*wall, &[]);
        }
        true
    }

    pub fn places(&self) -> usize {
        self.xs.len() * self.ys.len()
    }

    /// A shape at an end is a wall too, save for a place that lies in it. Its edge itself is free.
    fn build_around(&mut self, port: &Port) {
        let Some(wall) = port.wall else { return };
        let inner = Wall {
            left: wall.left + 0.5,
            top: wall.top + 0.5,
            right: wall.right - 0.5,
            bottom: wall.bottom - 0.5,
        };
        let doors: Vec<usize> = port
            .exits
            .iter()
            .map(|exit| exit.point)
            .filter(|point| {
                point.x > inner.left
                    && point.x < inner.right
                    && point.y > inner.top
                    && point.y < inner.bottom
            })
            .map(|point| before(&self.ys, point.y) * self.xs.len() + before(&self.xs, point.x))
            .collect();
        self.build(inner, &doors);
    }

    fn build(&mut self, wall: Wall, doors: &[usize]) {
        let Self {
            xs,
            ys,
            across,
            down,
        } = self;
        let wide = xs.len();
        let is_door = |a: usize, b: usize| doors.contains(&a) || doors.contains(&b);
        // From the last lane before the wall to the first one behind it, and the lanes that are in it
        let (left, right) = (up_to(xs, wall.left), before(xs, wall.right));
        let (top, bottom) = (up_to(ys, wall.top), before(ys, wall.bottom));
        for j in top..bottom {
            for i in left.saturating_sub(1)..right.min(wide.saturating_sub(1)) {
                let at = j * wide + i;
                if xs[i + 1] > wall.left && !is_door(at, at + 1) {
                    across[at] = true;
                }
            }
        }
        for j in top.saturating_sub(1)..bottom.min(ys.len().saturating_sub(1)) {
            if ys[j + 1] <= wall.top {
                continue;
            }
            for i in left..right {
                let at = j * wide + i;
                if !is_door(at, at + wide) {
                    down[at] = true;
                }
            }
        }
    }

    /// Whether one can go on from a place to that side: neither a wall nor the end of the grid is there. Those pieces
    /// that lead out of the grid count as walls.
    pub fn is_open(&self, at: usize, way: Way) -> bool {
        let wide = self.xs.len();
        let is_wall = match way {
            Way::North => at < wide || self.down[at - wide],
            Way::East => self.across[at],
            Way::South => self.down[at],
            Way::West => at == 0 || self.across[at - 1],
        };
        !is_wall
    }
}
