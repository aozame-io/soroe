//! The numbers that JavaScript writes, and what they mean. For each of the two ends: how many places it may leave by,
//! each as `x, y, way`, then 1 and the box of its shape, or 0 and four numbers that say nothing. Then how many walls
//! there are, and those. A box is `left, top, right, bottom`.

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Point {
    pub x: f64,
    pub y: f64,
}

/// Clockwise, so that the way back is two further on.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Way {
    North,
    East,
    South,
    West,
}

impl Way {
    pub const ALL: [Self; 4] = [Self::North, Self::East, Self::South, Self::West];

    pub const fn back(self) -> Self {
        match self {
            Self::North => Self::South,
            Self::East => Self::West,
            Self::South => Self::North,
            Self::West => Self::East,
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Exit {
    pub point: Point,
    /// None: it may leave to every side.
    pub way: Option<Way>,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Wall {
    pub left: f64,
    pub top: f64,
    pub right: f64,
    pub bottom: f64,
}

#[derive(Clone, Debug)]
pub struct Port {
    pub exits: Vec<Exit>,
    pub wall: Option<Wall>,
}

#[derive(Clone, Debug)]
pub struct Asked {
    pub from: Port,
    pub to: Port,
    pub walls: Vec<Wall>,
}

struct Reader<'a>(std::slice::Iter<'a, f64>);

impl Reader<'_> {
    fn number(&mut self) -> Option<f64> {
        self.0.next().copied().filter(|number| number.is_finite())
    }

    fn count(&mut self) -> Option<usize> {
        let number = self.number()?;
        // More than are left cannot be meant
        whole(number, self.0.len() + 1)
    }

    fn wall(&mut self) -> Option<Wall> {
        Some(Wall {
            left: self.number()?,
            top: self.number()?,
            right: self.number()?,
            bottom: self.number()?,
        })
    }

    fn exit(&mut self) -> Option<Exit> {
        let point = Point {
            x: self.number()?,
            y: self.number()?,
        };
        let number = self.number()?;
        let way = Way::ALL
            .into_iter()
            .enumerate()
            .find_map(|(index, way)| same(index, number).then_some(way));
        Some(Exit { point, way })
    }

    fn port(&mut self) -> Option<Port> {
        let count = self.count()?;
        let exits = (0..count)
            .map(|_| self.exit())
            .collect::<Option<Vec<_>>>()?;
        let has_wall = self.count()? == 1;
        let wall = self.wall()?;
        Some(Port {
            exits,
            wall: has_wall.then_some(wall),
        })
    }
}

/// The whole number that is meant, when it is less than `end`.
fn whole(number: f64, end: usize) -> Option<usize> {
    // Halved step by step: there is no way from f64 to usize that cannot lose something, and clippy stops those
    let as_number = |whole: usize| u32::try_from(whole).map_or(f64::INFINITY, f64::from);
    let (mut low, mut high) = (0, end);
    while low < high {
        let middle = usize::midpoint(low, high);
        if as_number(middle) + 0.5 < number {
            low = middle + 1;
        } else {
            high = middle;
        }
    }
    (low < end && (as_number(low) - number).abs() < 0.5).then_some(low)
}

/// Whether a number is this whole one.
fn same(whole: usize, number: f64) -> bool {
    u32::try_from(whole).is_ok_and(|whole| (f64::from(whole) - number).abs() < 0.5)
}

pub fn read(numbers: &[f64]) -> Option<Asked> {
    let mut reader = Reader(numbers.iter());
    let from = reader.port()?;
    let to = reader.port()?;
    let count = reader.count()?;
    let walls = (0..count)
        .map(|_| reader.wall())
        .collect::<Option<Vec<_>>>()?;
    (!from.exits.is_empty() && !to.exits.is_empty()).then_some(Asked { from, to, walls })
}

/// Things by their middles, and which of them are joined, by their numbers.
#[derive(Clone, Debug)]
pub struct Joined {
    /// How far apart two are at rest that are joined.
    pub rest: f64,
    pub places: Vec<Point>,
    pub edges: Vec<[usize; 2]>,
}

/// `rest`, how many things there are, how many lines, each thing as `x, y`, and each line as two numbers of things.
pub fn read_joined(numbers: &[f64]) -> Option<Joined> {
    let mut reader = Reader(numbers.iter());
    let rest = reader.number()?;
    let (things, lines) = (reader.count()?, reader.count()?);
    let places = (0..things)
        .map(|_| {
            Some(Point {
                x: reader.number()?,
                y: reader.number()?,
            })
        })
        .collect::<Option<Vec<_>>>()?;
    let edges = (0..lines)
        .map(|_| {
            let numbers = [reader.number()?, reader.number()?];
            let [a, b] = numbers.map(|number| whole(number, things));
            Some([a?, b?])
        })
        .collect::<Option<Vec<_>>>()?;
    (rest > 0.0).then_some(Joined {
        rest,
        places,
        edges,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    const FREE: [f64; 9] = [1.0, 5.0, 6.0, 4.0, 0.0, 0.0, 0.0, 0.0, 0.0];

    #[test]
    fn reads_the_ends_and_the_walls() {
        let at_shape = [1.0, 10.0, 0.0, 1.0, 1.0, 0.0, -5.0, 10.0, 5.0];
        let walls = [1.0, 1.0, 2.0, 3.0, 4.0];
        let asked = read(&[&at_shape[..], &FREE, &walls].concat()).unwrap();
        assert_eq!(asked.from.exits[0].way, Some(Way::East));
        assert_eq!(asked.from.wall.unwrap().right, 10.0);
        assert_eq!(asked.to.exits[0].way, None);
        assert_eq!(asked.to.wall, None);
        assert_eq!(asked.walls.len(), 1);
    }

    #[test]
    fn numbers_that_say_nothing_are_refused() {
        assert!(read(&[]).is_none());
        assert!(read(&[&FREE[..], &FREE].concat()).is_none());
        assert!(read(&[&FREE[..], &FREE, &[9.0, 1.0]].concat()).is_none());
        assert!(read(&[1.0, f64::NAN, 0.0, 0.0]).is_none());
        let no_exits = [0.0; 6];
        assert!(read(&[&no_exits[..], &FREE, &[0.0]].concat()).is_none());
    }

    #[test]
    fn reads_things_and_what_joins_them() {
        let joined = read_joined(&[50.0, 2.0, 1.0, 1.0, 2.0, 3.0, 4.0, 1.0, 0.0]).unwrap();
        assert_eq!(joined.places[1], Point { x: 3.0, y: 4.0 });
        assert_eq!(joined.edges, [[1, 0]]);
        // A line to a thing that is not there
        assert!(read_joined(&[50.0, 1.0, 1.0, 1.0, 2.0, 0.0, 1.0]).is_none());
        assert!(read_joined(&[50.0, 9.0]).is_none());
    }

    #[test]
    fn the_way_back_and_back_again_is_the_same() {
        for way in Way::ALL {
            assert_ne!(way.back(), way);
            assert_eq!(way.back().back(), way);
        }
    }
}
