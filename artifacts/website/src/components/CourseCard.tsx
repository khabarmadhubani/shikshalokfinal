import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Star, BookOpen, Users, ShoppingCart, Zap } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

interface CourseProps {
  course: any;
}

export function CourseCard({ course }: CourseProps) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const effectivePrice = course.discountedPrice ?? null;

  return (
    <>
      <Card className="overflow-hidden flex flex-col h-full group hover:shadow-lg transition-all duration-300 border-border/50 bg-card">
        <div className="relative aspect-video overflow-hidden bg-muted">
          {course.thumbnailUrl ? (
            <img 
              src={course.thumbnailUrl} 
              alt={course.title} 
              className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-primary/10 text-primary">
              <BookOpen className="h-12 w-12 opacity-50" />
            </div>
          )}
          <Badge className="absolute top-3 left-3 bg-background/90 text-foreground backdrop-blur hover:bg-background/90">
            {course.category}
          </Badge>
          {!course.isFree && effectivePrice && (
            <Badge className="absolute top-3 right-3 bg-red-500 text-white hover:bg-red-500">
              {Math.round(((course.price - effectivePrice) / course.price) * 100)}% OFF
            </Badge>
          )}
        </div>
        
        <CardContent className="p-5 flex-1 flex flex-col">
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
            {course.rating ? <span className="flex items-center gap-1"><Star className="h-3 w-3 text-amber-500 fill-amber-500" /> {course.rating}</span> : null}
            {course.rating && <span>•</span>}
            <span className="flex items-center gap-1"><Users className="h-3 w-3" /> {(course.studentsCount || 0).toLocaleString("en-IN")}</span>
            <span>•</span>
            <span className="flex items-center gap-1"><BookOpen className="h-3 w-3" /> {course.lessonsCount || 0} lessons</span>
          </div>
          
          <h3 className="font-bold text-lg leading-tight mb-2 line-clamp-2 group-hover:text-primary transition-colors">
            {course.title}
          </h3>
          
          {course.description && (
            <p className="text-sm text-muted-foreground line-clamp-2 mb-4 flex-1">{course.description}</p>
          )}
          
          <div className="flex items-center justify-between mt-auto">
            {course.instructor && (
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center overflow-hidden shrink-0">
                  {course.instructorAvatar ? (
                    <img src={course.instructorAvatar} alt={course.instructor} className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-xs font-medium text-muted-foreground">{course.instructor.charAt(0).toUpperCase()}</span>
                  )}
                </div>
                <span className="text-sm font-medium">{course.instructor}</span>
              </div>
            )}
            
            <div className="text-right">
              {course.isFree ? (
                <span className="font-bold text-lg text-green-600">Free</span>
              ) : effectivePrice ? (
                <div className="flex flex-col items-end">
                  <span className="font-bold text-lg text-primary">₹{effectivePrice.toLocaleString("en-IN")}</span>
                  <span className="text-sm text-muted-foreground line-through">₹{(course.price || 4999).toLocaleString("en-IN")}</span>
                </div>
              ) : (
                <span className="font-bold text-lg text-primary">₹{course.price || 4999}</span>
              )}
            </div>
          </div>
        </CardContent>
        
        <CardFooter className="p-5 pt-0 flex gap-2">
          <Button variant="outline" className="w-full" onClick={() => setPreviewOpen(true)}>
            Preview
          </Button>
          <Link href={`/courses/${course.id}`} className="w-full">
            {course.isFree ? (
              <Button className="w-full gap-1.5 bg-green-600 hover:bg-green-700">
                <Zap className="h-4 w-4" /> Enroll Free
              </Button>
            ) : (
              <Button className="w-full gap-1.5">
                <ShoppingCart className="h-4 w-4" /> Buy Now
              </Button>
            )}
          </Link>
        </CardFooter>
      </Card>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>{course.title}</DialogTitle>
            <DialogDescription>Course Preview</DialogDescription>
          </DialogHeader>
          <div className="aspect-video bg-black rounded-md flex items-center justify-center text-white relative overflow-hidden mb-4">
            {course.introVideoUrl ? (
              <video src={course.introVideoUrl} controls className="w-full h-full object-cover" />
            ) : (
              <div className="flex flex-col items-center">
                <BookOpen className="h-12 w-12 mb-2 opacity-50" />
                <p>Preview video not available</p>
              </div>
            )}
          </div>
          <div className="flex justify-between items-center">
            <div>
              {course.isFree ? (
                <p className="font-bold text-lg text-green-600">Free</p>
              ) : effectivePrice ? (
                <div className="flex items-center gap-2">
                  <p className="font-bold text-lg text-primary">₹{effectivePrice.toLocaleString("en-IN")}</p>
                  <p className="text-base text-muted-foreground line-through">₹{(course.price || 4999).toLocaleString("en-IN")}</p>
                </div>
              ) : (
                <p className="font-medium text-lg">₹{course.price || 4999}</p>
              )}
              <p className="text-sm text-muted-foreground">{course.lessonsCount || 0} lessons{course.duration ? ` • ${course.duration}` : ""}</p>
            </div>
            <Link href={`/courses/${course.id}`} onClick={() => setPreviewOpen(false)}>
              <Button size="lg">View Full Course</Button>
            </Link>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
