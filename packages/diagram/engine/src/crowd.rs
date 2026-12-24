//! How hard many things push one of them, all together. Those that are far away and near each other push as one, in
//! their middle (after Barnes and Hut): with 2,000 things that is some hundred sums for each instead of 2,000.

use crate::input::Point;

/// A square of the sheet is one push when it is seen from so many times its side.
const FAR: f64 = 1.1;
/// Things at nearly the same place would divide it for ever.
const DEEPEST: usize = 24;

#[derive(Clone, Copy, Default)]
struct Square {
    many: f64,
    /// The places of all that are in it, added up.
    sum: [f64; 2],
    side: f64,
    /// The first of its four quarters; none while all in it are at one place.
    quarters: Option<usize>,
}

#[derive(Default)]
pub struct Crowd {
    squares: Vec<Square>,
    left: Vec<usize>,
}

impl Crowd {
    /// Reads the places anew.
    pub fn read(&mut self, places: &[Point]) {
        let (mut low, mut high) = ([f64::INFINITY; 2], [f64::NEG_INFINITY; 2]);
        for place in places {
            low = [low[0].min(place.x), low[1].min(place.y)];
            high = [high[0].max(place.x), high[1].max(place.y)];
        }
        let side = (high[0] - low[0]).max(high[1] - low[1]).max(1.0) * 1.001;
        self.squares.clear();
        self.squares.push(Square {
            side,
            ..Square::default()
        });
        for place in places {
            self.put(*place, low);
        }
    }

    fn put(&mut self, place: Point, mut corner: [f64; 2]) {
        let mut at = 0;
        for deep in 0.. {
            let square = self.squares[at];
            let half = square.side / 2.0;
            let quarter = |x: f64, y: f64| {
                usize::from(x >= corner[0] + half) + 2 * usize::from(y >= corner[1] + half)
            };
            if square.many > 0.0 && square.quarters.is_none() && deep < DEEPEST {
                let first = self.squares.len();
                let new = Square {
                    side: half,
                    ..Square::default()
                };
                self.squares.extend([new; 4]);
                let [x, y] = square.sum.map(|sum| sum / square.many);
                self.squares[first + quarter(x, y)] = Square {
                    side: half,
                    ..square
                };
                self.squares[at].quarters = Some(first);
            }
            let square = &mut self.squares[at];
            square.many += 1.0;
            square.sum[0] += place.x;
            square.sum[1] += place.y;
            let Some(first) = square.quarters else { return };
            let next = quarter(place.x, place.y);
            if next % 2 == 1 {
                corner[0] += half;
            }
            if next >= 2 {
                corner[1] += half;
            }
            at = first + next;
        }
    }

    /// The push at a place, across and down. From `near` away it is as strong as that is long.
    pub fn push(&mut self, place: Point, near: f64) -> [f64; 2] {
        let mut by = [0.0; 2];
        self.left.push(0);
        while let Some(at) = self.left.pop() {
            let square = self.squares[at];
            if square.many == 0.0 {
                continue;
            }
            let dx = place.x - square.sum[0] / square.many;
            let dy = place.y - square.sum[1] / square.many;
            let away = dx * dx + dy * dy;
            let seen = square.side * FAR;
            match square.quarters {
                Some(first) if seen * seen > away => self.left.extend(first..first + 4),
                _ => {
                    let strength = near * near * square.many / away.max(1.0);
                    by[0] += dx * strength;
                    by[1] += dy * strength;
                }
            }
        }
        by
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_crowd_pushes_nearly_as_hard_as_each_by_itself() {
        let places: Vec<Point> = (0..400)
            .map(f64::from)
            .map(|i| Point {
                x: (i * 37.0) % 911.0,
                y: (i * 53.0) % 677.0,
            })
            .collect();
        let mut crowd = Crowd::default();
        crowd.read(&places);
        let mut worst = 0.0_f64;
        for place in &places {
            let mut each = [0.0; 2];
            for other in &places {
                let (dx, dy) = (place.x - other.x, place.y - other.y);
                let strength = 10_000.0 / (dx * dx + dy * dy).max(1.0);
                each[0] += dx * strength;
                each[1] += dy * strength;
            }
            let all = crowd.push(*place, 100.0);
            let off = (all[0] - each[0]).hypot(all[1] - each[1]);
            worst = worst.max(off / each[0].hypot(each[1]).max(1000.0));
        }
        assert!(worst < 0.15, "{worst}");
    }

    #[test]
    fn things_at_one_place_come_to_an_end() {
        let mut crowd = Crowd::default();
        crowd.read(&[Point { x: 3.0, y: 3.0 }; 50]);
        let still = crowd.push(Point { x: 3.0, y: 3.0 }, 10.0);
        assert!(still[0].abs() < 1e-9 && still[1].abs() < 1e-9);
    }
}
